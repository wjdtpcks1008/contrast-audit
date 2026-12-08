#!/usr/bin/env node
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

const thresholds = {
  AA: { normal: 4.5, large: 3 },
  AAA: { normal: 7, large: 4.5 },
};

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);

function luminance(color) {
  if (typeof color !== 'string' || !/^#(?:[a-f\d]{3}|[a-f\d]{6})$/i.test(color)) {
    throw new Error('expected an opaque hex color such as #fff or #ffffff');
  }
  let digits = color.slice(1);
  if (digits.length === 3) {
    digits = [...digits].map((channel) => channel.repeat(2)).join('');
  }
  const [red, green, blue] = digits.match(/../g).map((channel) => {
    const srgb = Number.parseInt(channel, 16) / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function audit(config, level) {
  if (!isObject(config)) throw new Error('expected a JSON object');
  const { colors, pairs } = config;
  if (!isObject(colors) || !Object.keys(colors).length) {
    throw new Error('colors must be a non-empty object');
  }
  if (!Array.isArray(pairs) || !pairs.length) {
    throw new Error('pairs must be a non-empty array');
  }

  const palette = new Map();
  for (const [name, color] of Object.entries(colors)) {
    try {
      palette.set(name, luminance(color));
    } catch (error) {
      throw new Error(`color "${name}": ${error.message}`);
    }
  }

  const names = new Set();
  return pairs.map((pair, index) => {
    if (!isObject(pair)) throw new Error(`pair ${index + 1} must be an object`);
    const { name, foreground, background, size = 'normal' } = pair;
    if (typeof name !== 'string' || !name.trim() || names.has(name)) {
      throw new Error(`pair ${index + 1} needs a unique, non-empty name`);
    }
    names.add(name);
    if (size !== 'normal' && size !== 'large') {
      throw new Error(`pair "${name}": size must be normal or large`);
    }
    if (!palette.has(foreground) || !palette.has(background)) {
      throw new Error(`pair "${name}": foreground and background must name colors in the palette`);
    }
    const foregroundLuminance = palette.get(foreground);
    const backgroundLuminance = palette.get(background);
    const ratio = (Math.max(foregroundLuminance, backgroundLuminance) + 0.05)
      / (Math.min(foregroundLuminance, backgroundLuminance) + 0.05);
    const minimum = thresholds[level][size];
    return { name, foreground, background, size, ratio, minimum, passed: ratio >= minimum };
  });
}

function main() {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: {
      help: { type: 'boolean', short: 'h' },
      level: { type: 'string', default: 'AA' },
      format: { type: 'string', default: 'text' },
    },
  });
  if (values.help) {
    console.log('Usage: node contrast-audit.mjs CONFIG.json [--level AA|AAA] [--format text|json]');
    return 0;
  }
  if (positionals.length !== 1) throw new Error('provide one JSON file, or use --help');
  const { level, format } = values;
  if (level !== 'AA' && level !== 'AAA') throw new Error('level must be AA or AAA');
  if (format !== 'text' && format !== 'json') throw new Error('format must be text or json');

  const pairs = audit(JSON.parse(readFileSync(positionals[0], 'utf8')), level);
  const failures = pairs.filter(({ passed }) => !passed).length;
  if (format === 'json') {
    console.log(JSON.stringify({ level, failures, pairs }, null, 2));
  } else {
    for (const { name, size, ratio, minimum, passed } of pairs) {
      console.log(`${passed ? 'PASS' : 'FAIL'} ${name} (${size}): ${ratio.toFixed(6)}:1, requires ${minimum}:1`);
    }
    console.log(`WCAG 2.2 ${level}: ${pairs.length - failures}/${pairs.length} passed`);
  }
  return failures ? 1 : 0;
}

try {
  process.exitCode = main();
} catch (error) {
  console.error(`error: ${error.message}`);
  process.exitCode = 2;
}

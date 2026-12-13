'use strict';
/**
 * The repo's CLAUDE.md doubles as the template installed into user projects. Its
 * "Developing This Framework" part only matters inside this repo, so the installer cuts the region
 * between the markers below: every installed session saves ~250 lines of context.
 */
const BEGIN = '<!-- ADLC:FRAMEWORK-DEV:BEGIN';
const END = '<!-- ADLC:FRAMEWORK-DEV:END -->';

function stripFrameworkDev(text) {
  const a = text.indexOf(BEGIN);
  const b = text.indexOf(END);
  if (a < 0 || b < a) return text;
  const after = text.slice(b + END.length).replace(/^\r?\n/, '');
  return text.slice(0, a) + after;
}

module.exports = { stripFrameworkDev, BEGIN, END };

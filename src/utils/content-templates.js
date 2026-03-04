/**
 * Content template loader and renderer
 *
 * Loads markdown templates from content/templates/ and renders
 * them with dynamic values (dates, stats, etc.)
 */

const fs = require('fs');
const path = require('path');

const TEMPLATES_DIR = path.join(__dirname, '../../content/templates');

function loadTemplate(name) {
  const filePath = path.join(TEMPLATES_DIR, `${name}.md`);
  if (!fs.existsSync(filePath)) {
    throw new Error(`Template not found: ${name}`);
  }
  return fs.readFileSync(filePath, 'utf8');
}

function render(template, vars = {}) {
  let result = template;
  for (const [key, value] of Object.entries(vars)) {
    result = result.replace(new RegExp(`{{${key}}}`, 'g'), value);
  }
  // Replace date helpers
  result = result.replace(/{{today}}/g, new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }));
  result = result.replace(/{{week}}/g, getWeekNumber());
  return result;
}

function getWeekNumber() {
  const now = new Date();
  const start = new Date(now.getFullYear(), 0, 1);
  const diff = now - start;
  return Math.ceil(diff / (7 * 24 * 60 * 60 * 1000));
}

module.exports = { loadTemplate, render };

'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const config = require('../admin/jsonConfig.json');

test('declares translation handling for the Admin configuration', () => {
    assert.ok(Object.hasOwn(config, 'i18n'));
    assert.ok(['boolean', 'string', 'object'].includes(typeof config.i18n));
    assert.notEqual(config.i18n, null);
});

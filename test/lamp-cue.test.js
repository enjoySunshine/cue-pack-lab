import {test} from 'node:test';
import * as assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import Pbf from 'pbf';

import {encode, decode} from '../index.js';

const draft = JSON.parse(readFileSync(new URL('./fixtures/lamp-cue.json', import.meta.url), 'utf8'));

const readBackCoordinates = [
    [1.234568, 0.1],
    [0.666667, 3.333333],
    [0.3, 8],
    [1, 5.555556],
    [9.876543, 4.2]
];

const expectedDifferences = [
    ['1.1000000021965661e-7', '0'],
    ['3.33333333379926e-7', '-3.33333333379926e-7'],
    ['-5.551115123125783e-17', '-3.552713678800501e-15'],
    ['-1.0000000005838672e-7', '4.4444444480262746e-7'],
    ['-2.0999999961190952e-7', '0']
];

const expectedMultiPointHex = '0a046c616d700a046e616d652a390a2808011a2490da9601c09a0cb9a945ead88a0395e12cd6d4b904c0b955b7b2aa02fec7bb08c7bca5016a0218036a030a0161720400000101';

function roundTrip(object) {
    const encoded = encode(object, new Pbf());
    const decoded = decode(new Pbf(encoded));
    return {encoded, decoded};
}

test('five-lamp cue packs all lamps and metadata into 71 bytes', () => {
    const {encoded, decoded} = roundTrip(draft);

    assert.equal(encoded.length, 71);
    assert.equal(Buffer.from(encoded).toString('hex'), expectedMultiPointHex);

    assert.equal(decoded.type, 'Feature');
    assert.equal(decoded.geometry.type, 'MultiPoint');
    assert.equal(decoded.geometry.coordinates.length, 5);
    assert.deepEqual(decoded.geometry.coordinates, readBackCoordinates);

    assert.equal(decoded.properties.lamp, 3);
    assert.equal(typeof decoded.properties.lamp, 'number');
    assert.equal(decoded.properties.name, 'a');

    draft.geometry.coordinates.forEach((original, lampIndex) => {
        readBackCoordinates[lampIndex].forEach((readBack, coordinateIndex) => {
            const difference = readBack - original[coordinateIndex];
            assert.equal(String(difference), expectedDifferences[lampIndex][coordinateIndex]);
        });
    });
});

test('ordered lamp chain as a LineString keeps the same five read-back positions', () => {
    const chain = {
        ...draft,
        geometry: {
            type: 'LineString',
            coordinates: draft.geometry.coordinates
        }
    };

    const {encoded, decoded} = roundTrip(chain);

    assert.equal(encoded.length, 71);
    assert.equal(decoded.geometry.type, 'LineString');
    assert.equal(decoded.geometry.coordinates.length, 5);
    assert.deepEqual(decoded.geometry.coordinates, readBackCoordinates);
    assert.equal(decoded.properties.lamp, 3);
    assert.equal(decoded.properties.name, 'a');
});

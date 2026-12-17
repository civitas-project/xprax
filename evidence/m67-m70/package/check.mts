import {contrast} from 'xprax/analyzer';
import {mount} from 'xprax/dialog';
import {resolve} from 'xprax/tokens';
import {context} from 'xprax/context';
import {operation} from 'xprax/operation';
const theme = {
	"primitive": {
		"canvas": {
			"$type": "color",
			"$value": { "colorSpace": "srgb", "components": [1, 1, 1] }
		},
		"ink": {
			"$type": "color",
			"$value": { "colorSpace": "srgb", "components": [0.08, 0.1, 0.13] }
		},
		"blue": {
			"$type": "color",
			"$value": { "colorSpace": "srgb", "components": [0, 0.26, 0.72] }
		},
		"red": {
			"$type": "color",
			"$value": { "colorSpace": "srgb", "components": [0.68, 0.03, 0.09] }
		},
		"contrast": {
			"$type": "color",
			"$value": { "colorSpace": "srgb", "components": [1, 1, 1] }
		},
		"base": { "$type": "dimension", "$value": { "value": 1, "unit": "rem" } }
	},
	"semantic": {
		"surface": { "$value": "{primitive.canvas}" },
		"text": { "$value": "{primitive.ink}" },
		"focus": { "$value": "{primitive.blue}" },
		"danger": { "$value": "{primitive.red}" },
		"on-danger": { "$value": "{primitive.contrast}" },
		"space": { "$value": "{primitive.base}" }
	},
	"component": {
		"surface": { "$value": "{semantic.surface}" },
		"text": { "$value": "{semantic.text}" },
		"focus": { "$value": "{semantic.focus}" },
		"danger": { "$value": "{semantic.danger}" },
		"on-danger": { "$value": "{semantic.on-danger}" },
		"space": { "$value": "{semantic.space}" }
	}
};
const op = operation(); op.start()?.(true);
if (op.state !== 'succeeded' || typeof mount !== 'function' || !resolve(theme).includes('--surface:') || context('dialog', []).exit !== 2 || contrast('#777777', '#ffffff').pass) throw Error('contract');
console.log('OK');

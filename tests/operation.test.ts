import { expect, test } from "bun:test";
import { operation } from "../packages/operation";

import { observer } from "../tools/observe";

test("only current request may settle; retry after failure only", () =>
	observer(undefined, "none")("retry", () => {
		const op = operation();
		const first = op.start();
		expect(first).toBeDefined();
		expect(op.start()).toBeUndefined();
		first?.(false);
		expect(op.state).toBe("failed");
		const retry = op.start();
		first?.(true);
		expect(op.state).toBe("pending");
		retry?.(true);
		expect(op.state).toBe("succeeded");
		expect(op.start()).toBeUndefined();
	}));

import {
	type Adapter,
	adapterContractVersion,
	type RegisteredAdapter,
	type Target,
} from "./contract";
import { flutterAdapter } from "./flutter";
import { webAdapter } from "./web";

export class AdapterRegistry {
	private adapters: Adapter[] = [];
	register(entry: RegisteredAdapter) {
		if (entry.contractVersion !== adapterContractVersion)
			throw new Error(
				`Incompatible adapter contract ${entry.contractVersion}; expected ${adapterContractVersion}`,
			);
		if (this.adapters.some((adapter) => adapter.id === entry.adapter.id))
			throw new Error(`Adapter already registered: ${entry.adapter.id}`);
		this.adapters.push(entry.adapter);
		return this;
	}
	select(target: Target) {
		return this.adapters.find((adapter) => adapter.supports(target));
	}
	list() {
		return this.adapters.map(({ id, version, contractVersion }) => ({
			id,
			version,
			contractVersion,
		}));
	}
}

/** Explicit registration only; adapters are never discovered from the project. */
export function defaultRegistry() {
	return new AdapterRegistry()
		.register({ contractVersion: adapterContractVersion, adapter: webAdapter })
		.register({
			contractVersion: adapterContractVersion,
			adapter: flutterAdapter,
		});
}

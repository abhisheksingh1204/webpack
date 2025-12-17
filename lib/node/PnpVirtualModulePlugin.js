/*
	MIT License http://www.opensource.org/licenses/mit-license.php
	Author Tobias Koppers @sokra
*/

"use strict";

// cspell:word pnpapi

const { parseResource } = require("../util/identifier");

const PLUGIN_NAME = "PnpVirtualModulePlugin";

const getPnpApi = () => {
	if (!process.versions || process.versions.pnp === undefined) return undefined;
	try {
		return require("pnpapi");
	} catch (/** @type {any} */ err) {
		return undefined;
	}
};

class PnpVirtualModulePlugin {
	/**
	 * @param {object} [options] options
	 * @param {ReturnType<typeof getPnpApi>} [options.pnpApi] injected pnp api (mainly for tests)
	 */
	constructor(options = {}) {
		this._pnpApi = options.pnpApi || getPnpApi();
	}

	/**
	 * @param {import("../Compiler")} compiler the compiler
	 * @returns {void}
	 */
	apply(compiler) {
		const pnpApi = this._pnpApi;
		const resolveVirtual = pnpApi && pnpApi.resolveVirtual;
		if (typeof resolveVirtual !== "function") return;

		compiler.hooks.normalModuleFactory.tap(PLUGIN_NAME, (nmf) => {
			nmf.hooks.afterResolve.tap(PLUGIN_NAME, (resolveData) => {
				const createData = resolveData.createData;
				// Respect explicit matchResource instructions
				if (!createData || createData.matchResource) return;
				const resource = createData.resource;
				if (typeof resource !== "string") return;

				const { path, query, fragment } = parseResource(resource);
				const realPath = resolveVirtual(path);
				if (!realPath || realPath === path) return;

				createData.matchResource = `${realPath}${query || ""}${fragment || ""}`;
				if (createData.resourceResolveData && createData.resourceResolveData.path) {
					createData.resourceResolveData = {
						...createData.resourceResolveData,
						path: realPath
					};
				}
			});
		});
	}
}

module.exports = PnpVirtualModulePlugin;

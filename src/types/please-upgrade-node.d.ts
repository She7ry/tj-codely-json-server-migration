declare module 'please-upgrade-node' {
  interface PleaseUpgradeNodeOptions {
    message?: (requiredVersion: string) => string
    exitCode?: number
  }

  interface Package {
    name?: string
    engines: { node: string }
  }

  /**
   * Exits the process when the running Node version doesn't satisfy
   * `pkg.engines.node` (only the `>=x.y.z` form is supported).
   */
  function pleaseUpgradeNode(
    pkg: Package,
    opts?: PleaseUpgradeNodeOptions
  ): void

  export default pleaseUpgradeNode
}

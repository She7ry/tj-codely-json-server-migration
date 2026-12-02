#!/usr/bin/env node
import { createRequire } from 'node:module'
import pleaseUpgradeNode from 'please-upgrade-node'
import cli from './index.js'
import type { PackageJson } from './index.js'

const pkg = createRequire(import.meta.url)('../../package.json') as PackageJson

pleaseUpgradeNode(pkg)
cli()

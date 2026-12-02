# json-server 框架迁移

将 `json-server 0.17.4` 从 Express 4 迁移到 Fastify 5。迁移后的命令行、HTTP 响应和 npm 发布包须满足[完整题面](instruction.md)中的兼容要求。

## 开始任务

阅读 [instruction.md](instruction.md)，在 [repo/](repo/) 内完成迁移。题面中的 `/workspace/repo` 对应这里的 `repo/`。交付迁移后的完整项目，并附实际执行的构建、测试和打包命令及结果。

## 开发环境

[environment/](environment/) 包含基准提供的 Docker 构建文件、起始源码快照和依赖清单。可在仓库根目录构建开发镜像。

```sh
docker build -t json-server-fw02 environment
```

镜像内的工作目录为 `/workspace/repo`。本地直接使用源码时，项目入口在 `repo/package.json`，启动脚本为 `repo/serve.sh`。

## 来源与许可

题目取自 [SWE Refactor Bench 的 fw02](https://github.com/Einsia/SWE-Refactor-Bench/blob/0d5d7310e64970826ffbe53fb53a349114acd69c/tasks/fw02-jsonserver-express-to-fastify/instruction.md)。[json-server 0.17.4](https://github.com/typicode/json-server/tree/v0.17.4) 使用 [MIT 许可证](repo/LICENSE)。基准材料的[许可证](benchmark-license/LICENSE)和[第三方声明](benchmark-license/NOTICE)随仓库提供。

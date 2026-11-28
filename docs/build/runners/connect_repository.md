---
description: Connect a GitHub, GitLab, Forgejo, or Gitea repository to Fluence Runners in the Fluence Console, so its CI/CD jobs run on Fluence.
---

# Connect a repository to Runners

This guide shows how to connect a repository to Runners in the Fluence Console, so that its CI/CD jobs run on Fluence. For how runners work, how jobs are billed, and the build cache, see [Runners concepts](./overview.md).

Before you start:

- Top up your balance. Jobs are billed from it. See [Payment and balance management](../balance.md).
- Have access to the CI settings of the repository: its workflows on GitHub, its CI/CD settings on GitLab, or its actions on Forgejo or Gitea.

## 1. Open Runners

In the sidebar of the [Fluence Console](https://console.fluence.ai), open **Runners**.

## 2. Connect the repository

1. Choose the CI provider of the repository: GitHub Actions, GitLab CI, or Forgejo / Gitea Actions. For GitLab, choose gitlab.com or a self-hosted GitLab.
2. Select the repository.
3. Apply what the console shows to the workflows, pipelines, or actions that should run on Fluence, so that their jobs ask for a Fluence runner.

## 3. Run a job

Start a workflow, pipeline, or action by hand, or push a change that starts one. The job runs on a Fluence runner. The **Runners** section lists the jobs of the repository.

## Link a repository again

The job history and the analytics of a repository stay when you link it again. Link it again after you removed the link, or after you moved the repository to another account or to another instance.

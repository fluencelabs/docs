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

## Forgejo and Gitea

Fluence reaches a Forgejo or Gitea instance through an API token of your account on that instance. The console asks for the instance URL, the scope, the owner, and the token.

### Choose the scope

- **Organization**: runs the actions of every repository of the organization. Choose it when the whole organization should run on Fluence.
- **One repository**: runs the actions of one repository only.

### Fill in the owner

The owner is the name that holds the target on the instance. In `https://git.example.com/nks`, the owner is `nks`. For the organization scope, the owner is the organization. For the repository scope, the owner is the organization or the user that holds the repository. When you paste the organization or repository URL into the console, the console fills in the owner, and for a repository also the repository name.

### Create the token

Create the token in the settings of your account on the instance:

- Forgejo: **Settings** > **Applications** > **Generate New Token**.
- Gitea: **User Settings** > **Applications** > **Manage Access Tokens**.

Select the permissions that match the scope:

- For the organization scope, use the token of an organization owner with the `write:organization` scope.
- For the repository scope, use the token of a repository administrator with the `write:repository` scope.

The token manages the runners of the organization or the repository, so Fluence needs the owner or administrator rights that the scope names. A token with narrower permissions fails when you connect.

### Set up webhooks

For Forgejo, there is nothing to set up. Fluence checks the job queue of the instance every 10 seconds and picks up a job that asks for a Fluence runner.

For Gitea 1.24 and later, you can also dispatch a job the moment it starts:

1. In the repository, open **Settings** > **Webhooks** > **Add webhook** > **Gitea**.
2. Paste the **Target URL** from the connect dialog.
3. Paste the **Secret** from the connect dialog.
4. Set **Trigger on** to **Custom events** and select **Workflow job**.
5. Set **POST Content Type** to `application/json` and keep the webhook **Active**.

The console shows the secret once. Reconnect the repository to rotate it.

Forgejo 17.0 and later can send webhook events when the status of a workflow job changes, but it names them `workflow_job_waiting`, `workflow_job_running`, and so on, and sends its own payload. Fluence does not read those events. The 10-second check covers Forgejo.

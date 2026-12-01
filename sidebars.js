// @ts-check

/** @type {import('@docusaurus/plugin-content-docs').SidebarsConfig} */
const sidebars = {
  stake: [
    "stake/overview",
    "stake/chain_migration",
  ],
  build: [
    "build/overview",
    "build/registration",
    "build/balance",
    "build/settings",
    {
      type: "category",
      label: "CPU Cloud",
      items: [
        "build/cpu_cloud/overview",
        "build/cpu_cloud/vm_rent",
        "build/cpu_cloud/manage_vm",
      ],
    },
    {
      type: "category",
      label: "GPU Cloud",
      items: [
        "build/gpu_cloud/overview",
        "build/gpu_cloud/instance_rent",
        "build/gpu_cloud/manage_instances",
      ],
    },
    {
      type: "category",
      label: "Cloud Agents",
      items: [
        "build/cloud_agents/overview",
        "build/cloud_agents/get_started",
        "build/cloud_agents/ai_providers",
        "build/cloud_agents/secrets",
        "build/cloud_agents/extensions",
        "build/cloud_agents/presets",
        "build/cloud_agents/manage_agents",
        "build/cloud_agents/troubleshooting",
      ],
    },
    {
      type: "category",
      label: "Runners",
      items: [
        "build/runners/overview",
        "build/runners/connect_repository",
      ],
    },
    {
      type: "category",
      label: "API",
      items: [
        "build/api/overview",
        "build/api/x402",
        "build/api/ssh_keys",
        "build/api/cpu_cloud",
        "build/api/gpu_cloud",
        "build/api/cloud_agents",
      ],
    },
  ],
  connect_servers: [
    "connect_servers/overview",
    "connect_servers/login",
    "connect_servers/hardware",
    "connect_servers/kubernetes",
    "connect_servers/subnets",
  ],
  build_with_ai: [
    "build_with_ai/overview",
    "build_with_ai/mcp",
    "build_with_ai/mcp_reference",
  ],
};

module.exports = sidebars;

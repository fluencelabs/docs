import type { BaseLayoutProps } from 'fumadocs-ui/layouts/shared';
import { gitConfig } from './shared';
import { FluenceLogo } from '@/components/fluence-logo';

export function baseOptions(): BaseLayoutProps {
  return {
    nav: {
      title: <FluenceLogo />,
      url: '/build/overview',
    },
    links: [
      {
        text: 'Fluence.ai',
        url: 'https://fluence.ai',
        external: true,
      },
      {
        text: 'Console',
        url: 'https://console.fluence.ai',
        external: true,
      },
      {
        text: 'API Reference',
        url: 'https://api.fluence.dev/scalar',
        external: true,
      },
      {
        text: 'Blog',
        url: 'https://fluence.ai/blog/',
        external: true,
      },
    ],
    githubUrl: `https://github.com/${gitConfig.user}/${gitConfig.repo}`,
  };
}

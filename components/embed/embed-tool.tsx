'use client';

import dynamic from 'next/dynamic';
import type { ComponentType } from 'react';

import type { EmbedToolLink } from '@/lib/embed';

// One dynamic import per tool, so an embed downloads only its own tool's code.
const EMBED_TOOLS: Record<EmbedToolLink, ComponentType> = {
  '/tools/sun-moon-rising-calculator': dynamic(() =>
    import('@/components/sun-moon-rising/sun-moon-rising-tool-content').then(m => m.SunMoonRisingToolContent),
  ),
  '/tools/daily-compound-interest-calculator': dynamic(() =>
    import('@/components/daily-compound-interest/daily-compound-tool-content').then(m => m.DailyCompoundToolContent),
  ),
  '/tools/indiana-child-support-calculator': dynamic(() =>
    import('@/components/indiana-child-support/child-support-tool-content').then(m => m.ChildSupportToolContent),
  ),
  '/tools/us-paycheck-calculator': dynamic(() =>
    import('@/components/us-paycheck/paycheck-tool-content').then(m => m.PaycheckToolContent),
  ),
  '/tools/generate-random-usernames': dynamic(() =>
    import('@/components/generate-random-usernames/generate-random-usernames-tool-content').then(
      m => m.GenerateRandomUsernamesToolContent,
    ),
  ),
  '/tools/generate-random-emails': dynamic(() =>
    import('@/components/generate-random-emails/generate-random-emails-tool-content').then(
      m => m.GenerateRandomEmailsToolContent,
    ),
  ),
  '/tools/generate-random-names': dynamic(() =>
    import('@/components/generate-random-names/generate-random-names-tool-content').then(
      m => m.GenerateRandomNamesToolContent,
    ),
  ),
  '/tools/generate-random-phone-numbers': dynamic(() =>
    import('@/components/generate-random-phone-numbers/generate-random-phone-numbers-tool-content').then(
      m => m.GenerateRandomPhoneNumbersToolContent,
    ),
  ),
  '/tools/generate-random-addresses': dynamic(() =>
    import('@/components/generate-random-addresses/generate-random-addresses-tool-content').then(
      m => m.GenerateRandomAddressesToolContent,
    ),
  ),
  '/tools/generate-random-uuids': dynamic(() =>
    import('@/components/generate-random-uuids/generate-random-uuids-tool-content').then(
      m => m.GenerateRandomUuidsToolContent,
    ),
  ),
  '/tools/generate-random-passwords': dynamic(() =>
    import('@/components/generate-random-passwords/generate-random-passwords-tool-content').then(
      m => m.GenerateRandomPasswordsToolContent,
    ),
  ),
  '/tools/generate-random-ip-addresses': dynamic(() =>
    import('@/components/generate-random-ip-addresses/generate-random-ip-addresses-tool-content').then(
      m => m.GenerateRandomIpAddressesToolContent,
    ),
  ),
  '/tools/cron-expression-generator': dynamic(() =>
    import('@/components/cron-expression-generator/cron-expression-generator-tool-content').then(
      m => m.CronExpressionGeneratorToolContent,
    ),
  ),
  '/tools/regex-tester': dynamic(() =>
    import('@/components/regex-tester/regex-tester-tool-content').then(m => m.RegexTesterToolContent),
  ),
  '/tools/base64-encoder-decoder': dynamic(() =>
    import('@/components/base64-tool/base64-tool-content').then(m => m.Base64ToolContent),
  ),
  '/tools/json-formatter-validator': dynamic(() =>
    import('@/components/json-tool/json-tool-content').then(m => m.JsonToolContent),
  ),
};

export function EmbedTool({ link }: { link: EmbedToolLink }) {
  const Tool = EMBED_TOOLS[link];
  return <Tool />;
}

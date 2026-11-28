<?php
/**
 * Copy this file to api/config.php and fill in your own keys.
 * api/config.php is git-ignored.
 *
 * Both values may also be supplied through the GITHUB_TOKEN and
 * SILICONFLOW_API_KEY environment variables.
 */
return [
    // Optional for public profiles, strongly recommended to avoid the
    // unauthenticated GitHub API limit (60 requests/hour per IP).
    'GITHUB_TOKEN' => '',

    // Optional. When empty, the endpoint still works and uses the
    // built-in deck roasts fallback instead of calling SiliconFlow.
    'SILICONFLOW_API_KEY' => '',
];

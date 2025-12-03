/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { default as assert } from 'assert';
import * as vscode from 'vscode';
import { getEnterpriseUri, getPRFetchQuery, sanitizeIssueTitle } from '../../github/utils';

describe('utils', () => {

	describe('getEnterpriseUri', () => {
		it('prioritizes githubPullRequests.github-enterprise.uri over github-enterprise.uri', async () => {
			await vscode.workspace.getConfiguration('githubPullRequests').update('github-enterprise.uri', 'https://github.contoso.com', vscode.ConfigurationTarget.Global);
			await vscode.workspace.getConfiguration('github-enterprise').update('uri', 'https://github.fabrikam.com', vscode.ConfigurationTarget.Global);

			const result = getEnterpriseUri();
			assert.strictEqual(result?.authority, 'github.contoso.com');

			// Cleanup
			await vscode.workspace.getConfiguration('githubPullRequests').update('github-enterprise.uri', undefined, vscode.ConfigurationTarget.Global);
			await vscode.workspace.getConfiguration('github-enterprise').update('uri', undefined, vscode.ConfigurationTarget.Global);
		});

		it('falls back to github-enterprise.uri when githubPullRequests.github-enterprise.uri is not set', async () => {
			await vscode.workspace.getConfiguration('github-enterprise').update('uri', 'https://github.example.com', vscode.ConfigurationTarget.Global);

			const result = getEnterpriseUri();
			assert.strictEqual(result?.authority, 'github.example.com');

			// Cleanup
			await vscode.workspace.getConfiguration('github-enterprise').update('uri', undefined, vscode.ConfigurationTarget.Global);
		});
	});

	describe('getPRFetchQuery', () => {
		it('replaces all instances of ${user}', () => {
			const user = 'rmacfarlane';
			const query = 'reviewed-by:${user} -author:${user}';
			const result = getPRFetchQuery(user, query)
			assert.strictEqual(result, 'is:pull-request reviewed-by:rmacfarlane -author:rmacfarlane type:pr');
		});
	});

	describe('sanitizeIssueTitle', () => {
		[
			{ input: 'Issue', expected: 'Issue' },
			{ input: 'Issue A', expected: 'Issue-A' },
			{ input: 'Issue  A', expected: 'Issue-A' },
			{ input: 'Issue     A', expected: 'Issue-A' },
			{ input: 'Issue @ A', expected: 'Issue-A' },
			{ input: "Issue 'A'", expected: 'Issue-A' },
			{ input: 'Issue "A"', expected: 'Issue-A' },
			{ input: '@Issue "A"', expected: 'Issue-A' },
			{ input: 'Issue "A"%', expected: 'Issue-A' },
			{ input: 'Issue .A', expected: 'Issue-A' },
			{ input: 'Issue ,A', expected: 'Issue-A' },
			{ input: 'Issue :A', expected: 'Issue-A' },
			{ input: 'Issue ;A', expected: 'Issue-A' },
			{ input: 'Issue ~A', expected: 'Issue-A' },
			{ input: 'Issue #A', expected: 'Issue-A' },
		].forEach(testCase => {
			it(`Transforms '${testCase.input}' into '${testCase.expected}'`, () => {
				const actual = sanitizeIssueTitle(testCase.input);
				assert.strictEqual(actual, testCase.expected);
			});
		});
	});
});
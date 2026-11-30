
## Pre-release confirmation

After checking the information below, click **Review deployments**, select <code>desktop-test</code> and click **Approve and deploy**. If anything is wrong, click **Reject**.

| Item | Release information |
| --- | --- |
| Release environment | <code>test</code> |
| Version | <code>1.0.0</code> |
| Update channel | <code>nightly</code> |
| Staged rollout percentage | Full rollout (not set) |
| Platform | <code>mac-arm64</code> |
| Test release ID | <code>aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa</code><br>Random prefix of the test download path, used to make the address harder to guess; consecutive update tests must use the same value. |
| Download URL preview | <a href="https&#58;//example.com/dsh-desk/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/bin/mac-arm64/deepseek-harness-1.0.0-mac-arm64.dmg">https&#58;//example.com/dsh-desk/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/bin/mac-arm64/deepseek-harness-1.0.0-mac-arm64.dmg</a><br>Target address after publication; not guaranteed to be downloadable before approval. |
| Update YAML | <a href="https&#58;//example.com/dsh-desk/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/feeds/mac-arm64/nightly-mac.yml">https&#58;//example.com/dsh-desk/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/feeds/mac-arm64/nightly-mac.yml</a><br>This release will update this file; before approval it may not exist or may still point to the old version. |
| Packaging source | <a href="https&#58;//github.com/owner/repo/actions/runs/10/attempts/2">View packaging run #10 · attempt 2</a><br>Source: <code>master @ bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb</code><br>Packaging machine: <code>fixture-runner</code> |
| Signing and notarization | DMG verified<br>App inside ZIP verified |
| Git tag | Not created (test environment) |

### After approval

1. Re-verify the artifacts and the release destination; stop if they differ from the approval summary.
2. Upload missing files and skip existing files with identical content; stop on a content conflict.
3. Update the update YAML above and save the release record.

**This run only publishes test and does not modify production.**

<details>
<summary>Technical details and file list</summary>

COS bucket: <code>fixture-1250000000</code>

The release ID is taken from the original packaging artifact manifest. Packaging prefers the form field `test_release_id`; if left empty it uses `DOWNLOAD_TEST_RELEASE_ID` from the machine `presets/test.env`. It is not selected again at publication.

Approval summary SHA-256: <code>cccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccccc</code>

4 files in total; sizes and SHA-256 values correspond to the bytes actually uploaded, including the updated YAML content.

| File | Size | SHA-256 |
| --- | --- | --- |
| <a href="https&#58;//example.com/dsh-desk/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/bin/mac-arm64/deepseek-harness-1.0.0-mac-arm64.dmg">deepseek-harness-1.0.0-mac-arm64.dmg</a> | 11 bytes | <code>eac5da462cb16554774d722fa4093739ffc9ade2f4c6e8ee54041e71908f1408</code> |
| <a href="https&#58;//example.com/dsh-desk/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/bin/mac-arm64/deepseek-harness-1.0.0-mac-arm64.zip">deepseek-harness-1.0.0-mac-arm64.zip</a> | 23 bytes | <code>7039e7b3e00d39fbfb2948ba31b6216ac9ffff01b4117a1cec08025255d9ad10</code> |
| <a href="https&#58;//example.com/dsh-desk/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/bin/mac-arm64/deepseek-harness-1.0.0-mac-arm64.zip.blockmap">deepseek-harness-1.0.0-mac-arm64.zip.blockmap</a> | 16 bytes | <code>4fd6c7d73e713d7f54f173dfc845d046d267f9e62c80a92670b0696131bfb74a</code> |
| <a href="https&#58;//example.com/dsh-desk/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa/feeds/mac-arm64/nightly-mac.yml">nightly-mac.yml</a> | 276 bytes | <code>86180a8b9207744d8300e993040f28ad8812f16cf30367b2f04f5dcfadb87452</code> |

</details>

If the repository is public, the download paths in this summary and the release ID of a test release are also public. The random prefix is not a substitute for access control.

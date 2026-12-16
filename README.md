<h1 align="center">
  <img src=".github/assets/gallery-banner.svg" alt="React Native ExecuTorch Gallery — on-device AI, private and offline" width="960">
</h1>

<p align="center">
  <img src=".github/assets/vision.webp" width="240" alt="Live object detection labels objects in the camera feed">
  <img src=".github/assets/chat.webp" width="240" alt="Local chat explains the principle of least action with a rendered equation">
  <img src=".github/assets/search.webp" width="240" alt="Multimodal search ranks photos for a peaceful place and a city skyline">
</p>

## Demos

Explore the categories below. Each demo links to its screen implementation.

<details>
<summary><strong>Generative AI</strong></summary>

- [Local chat](<src/app/(screens)/llm-chat.tsx>)
- [Image descriptions](<src/app/(screens)/image-description.tsx>)
- [Media stories](<src/app/(screens)/media-stories.tsx>)
- [Tiny widget builder](<src/app/(screens)/widget-builder.tsx>)
- [Text to image](<src/app/(screens)/text-to-image.tsx>)

</details>

<details>
<summary><strong>Computer vision</strong></summary>

- [Depth estimation](<src/app/(screens)/depth-estimation.tsx>)
- [Photo cleanup](<src/app/(screens)/inpainting.tsx>)
- [Style transfer](<src/app/(screens)/style-transfer.tsx>)
- [Instance segmentation](<src/app/(screens)/instance-segmentation.tsx>)
- [Pose estimation](<src/app/(screens)/keypoint-detection.tsx>)
- [Text recognition](<src/app/(screens)/ocr.tsx>)
- [Semantic segmentation](<src/app/(screens)/semantic-segmentation.tsx>)
- [Object detection](<src/app/(screens)/object-detection.tsx>)
- [Image classification](<src/app/(screens)/image-classification.tsx>)

</details>

<details>
<summary><strong>Real time</strong></summary>

- [Matrix code rain](<src/app/(screens)/silhouette-rain.tsx>)
- [Live object detection](<src/app/(screens)/realtime-object-detection.tsx>)

</details>

<details>
<summary><strong>Audio & speech</strong></summary>

- [Text to speech](<src/app/(screens)/text-to-speech.tsx>)
- [Voice cloning](<src/app/(screens)/voice-cloning.tsx>)
- [Speech to text](<src/app/(screens)/speech-to-text.tsx>)
- [Voice activity detection](<src/app/(screens)/voice-activity-detection.tsx>)

</details>

<details>
<summary><strong>Embeddings & search</strong></summary>

- [Multimodal search](<src/app/(screens)/image-embeddings.tsx>)
- [ColBERT retrieval](<src/app/(screens)/colbert-retrieval.tsx>)

</details>

<details>
<summary><strong>Natural language processing</strong></summary>

- [Privacy filter](<src/app/(screens)/privacy-filter.tsx>)
- [Translation](<src/app/(screens)/translation.tsx>)

</details>

## Getting started

Requirements: Node.js 24 and npm. Git/source builds also use Corepack for the library’s pinned Yarn version. Native builds require Xcode 27 or newer for iOS, or Android Studio and Java 17 for Android.

```bash
nvm use
corepack enable
npm run deps:sync
npm run ios        # or npm run android
```

The app uses Expo SDK 58 and React Native 0.88, targeting iOS 17+ and Android 13+. It requires a native build; Expo Go is not supported.

## Choosing the library version

[`executorch.json`](executorch.json) records the selected source. The gallery currently pins a commit from `main` for versorMT-EU10 translation. Run `npm run deps:sync` on a fresh checkout to build the pinned package and install dependencies. The translation demo requires a library version that includes versorMT-EU10.

```bash
npm run deps:status                    # Show the selection and installed version
npm run deps:sync                      # Restore the recorded choice
```

Choose a published release:

```bash
npm run deps:use -- npm latest
```

Replace `latest` with an exact published version or another npm dist-tag. Tags resolve to an exact version before installation.

Choose cutting-edge source:

```bash
npm run deps:use -- git main
```

A branch, tag, or commit is accepted. The resolved commit is saved; `deps:sync` reuses that pin. Run the selection command again to update a moving branch. Git builds use the source repository's pinned Yarn and a managed checkout in the ignored `.executorch/` directory.

Use an existing monorepo while developing the library:

```bash
npm run deps:use -- local ../react-native-executorch
# Existing shortcut:
npm run deps:local
```

Local mode builds the working tree, including uncommitted changes. Before sharing a version change, choose a published release or a Git revision that CI can fetch. The selector never switches or resets your editable library checkout.

Commit `executorch.json`, `package.json`, and `package-lock.json` together after changing the selection, and rebuild the native app. The chosen library must support the APIs used by this gallery revision.

Source builds are packed into content-addressed `.local-packages/*.tgz` files, exercising the package's exports, postinstall, and native autolinking. These snapshots are ignored by Git: run `deps:sync` on a fresh checkout to restore the recorded archive and perform a frozen `npm ci` installation. Sync fails rather than rewriting the dependency selection if a rebuilt archive differs. Library source is a snapshot, not a live symlink. The package's `nativeLibsVersion` selects its prebuilt ExecuTorch binaries; building the underlying C++ runtime is a separate workflow.

## Development and testing

```bash
npm start               # Metro for an installed development build
npm run check           # All fast checks used in CI
npm test                # Version-selector regression tests
npm run typecheck
npm run lint
npm run format:check
```

Lefthook installs pre-commit checks with the dev dependencies. If hooks were skipped,
run `npm run hooks:install`. Hooks check formatting without modifying staged files.

For native release builds and model/device checks,
see [Verification](.agents/skills/gallery-verification/SKILL.md). CI builds Android and iOS
release binaries on pull requests ready for review without signing credentials.
Draft pull requests skip CI; marking them ready starts the checks and builds.

## Documentation

Library guides and API references: **[docs.swmansion.com/react-native-executorch](https://docs.swmansion.com/react-native-executorch/)**.

## React Native ExecuTorch Gallery is created by Software Mansion AI Labs

<a href="https://ai.swmansion.com/?utm_source=react-native-executorch-gallery&utm_medium=readme">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/software-mansion/react-native-executorch/main/docs/static/img/swm_ai_labs_dark.svg">
    <img src="https://raw.githubusercontent.com/software-mansion/react-native-executorch/main/docs/static/img/swm_ai_labs.svg" alt="Software Mansion AI Labs" width="122" height="80" align="left">
  </picture>
</a>

We're an end-to-end AI development lab focused on local and hybrid AI. We build and fine-tune models, deploy them anywhere and turn them into agents that solve real business problems. [Hire us](https://ai.swmansion.com/?utm_source=react-native-executorch-gallery&utm_medium=readme#contact).

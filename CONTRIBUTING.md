# Contributing

Bug reports, ideas and pull requests are welcome. For larger changes, open an issue first so the approach can be agreed on before you start.

## Making a change

1. Fork the repository and create a branch from `dev`, named like `feat/<topic>` or `fix/<topic>`.
2. Set up the project with the [README](README.md#local-development).
3. Follow the conventions in [AGENTS.md](AGENTS.md).
4. Run the checks that CI runs:

   ```bash
   pnpm format:check
   pnpm --filter web lint
   pnpm --filter @simpictures/gdpr-export typecheck
   ```

5. Write commit messages as [Conventional Commits](https://www.conventionalcommits.org/), e.g. `feat(catalog): add airline filters`.
6. Open a pull request to `dev`. A maintainer reviews and merges it.

## Contribution terms

By submitting a contribution, you agree that:

- You wrote it yourself, or have the right to submit it under these terms.
- It may be published under the [SimPictures License](LICENSE.md).
- You give Nikolai Zakharov, the owner of SimPictures, a perpetual, worldwide, non-exclusive, royalty-free, irrevocable and transferable license to use, change, distribute and sublicense it under any terms, including commercial ones.

You keep the copyright to your contribution. The last term lets SimPictures accept paid supporters and give others permission for commercial use.

// The repository's address on GitHub, from "repository" in the root package.json. The shell's GitHub link, the CI
// badge and the links to files on /proof all use it.
import root from '../../../../package.json';

export const githubUrl = root.repository.url.replace(/\.git$/, '');

/** A file or folder in the repository, on the main branch. */
export const githubFile = (path: string) => `${githubUrl}/${/\.[a-z]+$/.test(path) ? 'blob' : 'tree'}/main/${path}`;

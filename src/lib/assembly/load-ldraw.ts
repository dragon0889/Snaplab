import type { Group } from "three";

/** `0 FILE name` lines of a packed .mpd: the loader must be told that each embedded file is its own path. */
export function embeddedFileNames(mpd: string): string[] {
  return [...mpd.matchAll(/^0 FILE (.+?)\s*$/gm)].map((m) => m[1]);
}

/**
 * Loads a packed .mpd (scripts/ldraw/pack-ldraw.mjs) with three's LDrawLoader. three is imported lazily so that the
 * lesson list does not pay for it. Needs the file map and the default colours set by hand: see docs/ldraw-pipeline.md.
 */
export async function loadLDrawModel(mpd: string): Promise<Group> {
  const [{ LDrawLoader }, { LDrawConditionalLineMaterial }] = await Promise.all([
    import("three/examples/jsm/loaders/LDrawLoader.js"),
    import("three/examples/jsm/materials/LDrawConditionalLineMaterial.js"),
  ]);
  const loader = new LDrawLoader();
  loader.setConditionalLineMaterial(LDrawConditionalLineMaterial);
  loader.addDefaultMaterials();
  const map: Record<string, string> = {};
  for (const name of embeddedFileNames(mpd)) map[name] = name;
  loader.setFileMap(map);
  return new Promise<Group>((resolve, reject) => loader.parse(mpd, resolve, reject));
}

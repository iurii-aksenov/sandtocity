import type { ArchivePhoto } from "./archive";

/** Anchor on How it works with the terms of Arina's photos. */
export const ARINA_LICENSE_HASH = "#photo-license";

/** The page with a photo's terms. Arina's are ours (all rights reserved), so they have none here: see `ARINA_LICENSE_HASH`. */
export function photoLicenseUrl({ license }: Pick<ArchivePhoto, "license">): string | undefined {
  const cc = /^CC (BY(?:-NC)?(?:-SA)?) (\d\.\d)(?: ([a-z]{2}))?$/.exec(license);
  if (cc) return `https://creativecommons.org/licenses/${cc[1].toLowerCase()}/${cc[2]}/${cc[3] ? `${cc[3]}/` : ""}`;
  return {
    CC0: "https://creativecommons.org/publicdomain/zero/1.0/",
    "Public domain": "https://creativecommons.org/publicdomain/mark/1.0/",
    // The US National Archives' own statement: free in the US, other countries may differ.
    "No Copyright – United States": "https://rightsstatements.org/page/NoC-US/1.0/",
    "No known copyright restrictions": "https://www.flickr.com/commons/usage/",
    // UK public sector information, as the Qatar Digital Library marks the British Library's Curzon album.
    "OGL v3.0": "https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/",
    GFDL: "https://www.gnu.org/copyleft/fdl.html",
  }[license];
}

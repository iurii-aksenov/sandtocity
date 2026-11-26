import type { ArchivePhoto } from "@/lib/archive";
import { photoLicenseUrl } from "@/lib/photo-license";

/** The licence of a photo, linked to its text: CC licences ask for the link wherever the photo is shown. */
export default function PhotoLicense({ photo, className }: { photo: ArchivePhoto; className: string }) {
  const href = photoLicenseUrl(photo);
  if (!href) return <>{photo.license}</>;
  return (
    <a href={href} target="_blank" rel="license noreferrer" dir="ltr" className={className}>
      {photo.license}
    </a>
  );
}

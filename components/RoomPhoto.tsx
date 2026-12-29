import RoomArt, { type RoomPalette, type RoomVariant } from "./RoomArt";

type PhotoProps = { name: string; alt?: string; first?: boolean; night?: boolean; sizes?: string };

const Shot = ({ name, alt = "", first = false, sizes, className = "" }: PhotoProps & { className?: string }) => (
  <img
    src={`/photos/${name}.webp`}
    srcSet={`/photos/${name}-640.webp 640w, /photos/${name}.webp 1152w`}
    sizes={sizes}
    alt={alt}
    width={1152}
    height={864}
    loading={first ? "eager" : "lazy"}
    fetchPriority={first ? "high" : undefined}
    decoding="async"
    draggable={false}
    className={`w-full h-full object-cover ${className}`}
  />
);

/**
 * A room photo from public/photos: <name>.webp (1152 px) and <name>-640.webp for phones.
 * With `night` there is also <name>-night.webp: the same shot after dark, which the light lever fades in.
 */
export function Photo({ sizes = "(min-width: 1024px) 30vw, (min-width: 640px) 50vw, 100vw", ...p }: PhotoProps) {
  if (!p.night) return <Shot {...p} sizes={sizes} />;
  return (
    <div className="relative w-full h-full">
      <Shot {...p} sizes={sizes} />
      <Shot name={`${p.name}-night`} sizes={sizes} className="photo-night absolute inset-0" />
      <span className="photo-sunset absolute inset-0" aria-hidden="true" />
    </div>
  );
}

type Room = { photo?: string; night?: boolean; p: RoomPalette; v: RoomVariant };

export const RoomBefore = ({ room, alt }: { room: Room; alt?: string }) =>
  room.photo ? <Photo name={`${room.photo}-before`} night={room.night} alt={alt} /> : <RoomArt worn variant={room.v} className="w-full h-full" />;
export const RoomAfter = ({ room, alt }: { room: Room; alt?: string }) =>
  room.photo ? <Photo name={`${room.photo}-after`} night={room.night} alt={alt} /> : <RoomArt palette={room.p} variant={room.v} className="w-full h-full" />;

/** A close-up of the work itself: public/photos/service-<slug>.webp. It only dims a little with the light lever. */
export const ServicePhoto = ({ slug, sizes = "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw", className = "" }: { slug: string; sizes?: string; className?: string }) => (
  <Shot name={`service-${slug}`} sizes={sizes} className={`photo-dim ${className}`} />
);

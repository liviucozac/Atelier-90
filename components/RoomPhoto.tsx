import RoomArt, { type RoomPalette, type RoomVariant } from "./RoomArt";

/**
 * A room photo from public/photos: <name>.webp (1152 px) and <name>-640.webp for phones.
 * Projects without a photo still show the drawing.
 */
export function Photo({ name, alt = "", first = false, sizes = "(min-width: 1024px) 30vw, (min-width: 640px) 50vw, 100vw" }: { name: string; alt?: string; first?: boolean; sizes?: string }) {
  return (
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
      className="w-full h-full object-cover"
    />
  );
}

type Room = { photo?: string; p: RoomPalette; v: RoomVariant };

export const RoomBefore = ({ room, alt }: { room: Room; alt?: string }) =>
  room.photo ? <Photo name={`${room.photo}-before`} alt={alt} /> : <RoomArt worn variant={room.v} className="w-full h-full" />;
export const RoomAfter = ({ room, alt }: { room: Room; alt?: string }) =>
  room.photo ? <Photo name={`${room.photo}-after`} alt={alt} /> : <RoomArt palette={room.p} variant={room.v} className="w-full h-full" />;

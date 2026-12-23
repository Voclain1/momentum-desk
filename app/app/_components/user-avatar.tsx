import { User } from "lucide-react";

/**
 * Default user avatar (Voclain, Dec 23 2026): no initials beside names.
 * A restrained royal-blue gradient squircle with a real User icon;
 * the user's photo when one exists (Better Auth user.image).
 */
export function UserAvatar({
  image,
  size = "md",
}: {
  image?: string | null;
  size?: "sm" | "md" | "lg";
}) {
  const iconSize = size === "lg" ? 24 : size === "sm" ? 16 : 19;
  return (
    <span className={`user-avatar user-avatar-${size}`} aria-hidden>
      {image ? (
        // User-supplied photo URL/data; plain img keeps any host working.
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt="" />
      ) : (
        <User size={iconSize} strokeWidth={1.9} />
      )}
    </span>
  );
}

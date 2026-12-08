import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getInitials } from "@/lib/format/date";
import { cn } from "@/lib/utils";

interface UserAvatarProps {
  name?: string | null;
  image?: string | null;
  avatarColor?: string | null;
  size?: "sm" | "default" | "lg";
  className?: string;
  style?: React.CSSProperties;
}

export function UserAvatar({
  name,
  image,
  avatarColor,
  size = "sm",
  className,
  style,
}: UserAvatarProps) {
  const displayName = name?.trim() || "User";
  const resolvedSrc = image?.trim() || "/avatars/default-user.svg";

  return (
    <Avatar size={size} className={cn("overflow-hidden", className)} style={style}>
      <AvatarImage
        src={resolvedSrc}
        alt={displayName}
        className="object-cover"
      />
      <AvatarFallback
        style={{ backgroundColor: avatarColor || "#0f766e" }}
        className="text-[10px] font-semibold text-white"
      >
        {getInitials(displayName)}
      </AvatarFallback>
    </Avatar>
  );
}


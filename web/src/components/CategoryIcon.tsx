import {
  HeadphonesIcon,
  LaptopIcon,
  PackageIcon,
  SmartphoneIcon,
  TabletIcon,
  type LucideIcon,
  type LucideProps,
} from 'lucide-react'

// Icon shown next to each category name, picked by the category slug from seed.sql.
// A new category without an entry here gets a plain box.
const ICONS: Record<string, LucideIcon> = {
  'dien-thoai': SmartphoneIcon,
  laptop: LaptopIcon,
  tablet: TabletIcon,
  'phu-kien': HeadphonesIcon,
}

export default function CategoryIcon({ slug, ...props }: { slug: string } & LucideProps) {
  const Icon = ICONS[slug] ?? PackageIcon
  return <Icon {...props} />
}

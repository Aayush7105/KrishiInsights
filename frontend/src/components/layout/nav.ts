import {
  CloudAngledRainIcon,
  DashboardSpeed01Icon,
  DashboardSquare01Icon,
  FileChartColumnIcon,
  MapsLocation01Icon,
  SproutIcon,
  TableIcon,
  WheatIcon,
} from "@hugeicons/core-free-icons";
import type { IconSvgElement } from "@hugeicons/react";

type NavItem = {
  title: string;
  href: string;
  icon: IconSvgElement;
  planned?: boolean;
};

type NavGroup = {
  label: string;
  items: NavItem[];
};

export const navGroups: NavGroup[] = [
  {
    label: "Analytics",
    items: [
      { title: "Dashboard", href: "/", icon: DashboardSquare01Icon },
      { title: "Data Explorer", href: "/explorer", icon: TableIcon },
      { title: "Crop Analysis", href: "/crops", icon: WheatIcon },
      { title: "Regional Comparison", href: "/regions", icon: MapsLocation01Icon },
      { title: "Rainfall Analysis", href: "/rainfall", icon: CloudAngledRainIcon },
    ],
  },
  {
    label: "Export",
    items: [{ title: "Reports", href: "/reports", icon: FileChartColumnIcon }],
  },
  {
    label: "Machine Learning",
    items: [
      { title: "Yield Prediction", href: "/prediction", icon: SproutIcon, planned: true },
      { title: "Model Performance", href: "/model-performance", icon: DashboardSpeed01Icon, planned: true },
    ],
  },
];

export const allNavItems = navGroups.flatMap((group) => group.items).filter((item) => !item.planned);

export function isActive(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

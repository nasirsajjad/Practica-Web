import type { SVGProps } from "react";

function icon(name: string) {
  return function PracticaIcon({
    size = 24,
    ...props
  }: SVGProps<SVGSVGElement> & { size?: number | string }) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        aria-hidden="true"
        focusable="false"
        {...props}
      >
        <use href={`/practica-icons.svg#${name}`} />
      </svg>
    );
  };
}
export const ArrowUpRight = icon("Export");
export const ArrowRight = icon("ArrowRight");
export const Search = icon("SearchNormal1");
export const Menu = icon("HambergerMenu");
export const Bell = icon("Notification");
export const ChevronDown = icon("ArrowDown2");
export const Pause = icon("Pause");
export const Play = icon("Play");
export const Mic2 = icon("Microphone2");
export const BookOpen = icon("Book1");
export const Code2 = icon("Code");
export const Calendar = icon("Calendar1");
export const UserRound = icon("User");
export const Bookmark = icon("Archive");
export const Timer = icon("Timer1");
export const BriefcaseBusiness = icon("Briefcase");
export const GraduationCap = icon("Teacher");
export const FolderOpen = icon("FolderOpen");
export const MonitorPlay = icon("MonitorRecorder");
export const LayoutDashboard = icon("Element3");
export const History = icon("Clock");
export const Settings = icon("Setting2");
export const ChartNoAxesColumn = icon("Diagram");
export const PencilLine = icon("Edit2");
export const Layers = icon("Layer");
export const Palette = icon("ColorSwatch");
export const Wrench = icon("Setting4");
export const Microscope = icon("Microscope");
export const ClipboardCheck = icon("ClipboardTick");
export const Compass = icon("Discover");
export const Map = icon("Map1");
export const Users = icon("People");
export const Presentation = icon("PresentionChart");
export const X = icon("CloseSquare");
export const Mic = icon("Microphone2");
export const Volume2 = icon("VolumeHigh");

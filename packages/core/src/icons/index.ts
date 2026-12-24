// The app's icon set. Every icon in the product is imported from here, so a change of icon is one edit.
// Library: Phosphor, duotone weight (D-054). Each icon takes the color of its context, and the
// tint comes from the library. See docs/brand/identity.md section 4.
import {
  ArrowLeft, ArrowRight, ArrowUUpLeft, ArrowsClockwise, CalendarBlank, CalendarCheck, CalendarDots,
  CalendarX, Camera, CaretDown, ChalkboardTeacher, ChartLine, Check, CheckCircle, ChatCircle, ChatCircleText,
  Bell, DotsThree, DownloadSimple, Eye, EyeSlash, Flag, FlagCheckered, Funnel, Gauge, Gear, GoogleLogo,
  Heartbeat, HandsClapping, Info, Key, Lightning, MagnifyingGlass, MapPin, Moon, Mountains, Notebook,
  NotePencil, Pause, PencilSimple, PersonSimpleRun, PlugsConnected, Play, Plus, ShareNetwork, SignOut, Smiley, Sun,
  Timer, Trash, Trophy, User, UserPlus, Users, Warning, WarningCircle, Watch, X, Ruler,
} from "@phosphor-icons/react";
import {
  Barbell as BarbellPhosphor,
  Bicycle as BicyclePhosphor,
  HandFist as HandFistPhosphor,
  Bed as BedPhosphor,
  Leaf as LeafPhosphor,
  Path as PathPhosphor,
  Repeat as RepeatPhosphor,
  UserCircle as UserCirclePhosphor,
} from "@phosphor-icons/react";
import { brandIcon } from "./brandIcon";

const rawIcons = {
  // Training: the things an athlete records about a run
  run: PersonSimpleRun,
  distance: Ruler,
  time: Timer,
  heartRate: Heartbeat,
  zone: Gauge,
  elevation: Mountains,
  feeling: Smiley,
  // Plans and schedule
  week: CalendarBlank,
  plannedRun: CalendarDots,
  plan: CalendarCheck,
  missedRun: CalendarX,
  template: Notebook,
  log: NotePencil,
  progress: ChartLine,
  // People and coaching
  coach: ChalkboardTeacher,
  athlete: User,
  athletes: Users,
  invite: UserPlus,
  message: ChatCircle,
  comment: ChatCircleText,
  notification: Bell,
  encourage: HandsClapping,
  // Race Day
  race: Flag,
  raceFinish: FlagCheckered,
  milestone: Trophy,
  location: MapPin,
  checkIn: Camera,
  shareLink: ShareNetwork,
  // Devices and sync
  garmin: Watch,
  sync: ArrowsClockwise,
  connect: PlugsConnected,
  key: Key,
  // Actions
  add: Plus,
  edit: PencilSimple,
  remove: Trash,
  done: Check,
  close: X,
  pause: Pause,
  play: Play,
  search: MagnifyingGlass,
  filter: Funnel,
  more: DotsThree,
  back: ArrowLeft,
  forward: ArrowRight,
  expand: CaretDown,
  download: DownloadSimple,
  settings: Gear,
  signOut: SignOut,
  show: Eye,
  hide: EyeSlash,
  undo: ArrowUUpLeft,
  // Status: the four status colors (D-025)
  success: CheckCircle,
  warning: Warning,
  error: WarningCircle,
  info: Info,
  // Appearance and sign-in
  lightMode: Sun,
  darkMode: Moon,
  googleSignIn: GoogleLogo,
  account: UserCirclePhosphor,
  // One icon for each kind of workout in a plan. Easy runs use `run`, tempo runs `zone`, and races `race`.
  longRun: PathPhosphor,
  intervalsRun: RepeatPhosphor,
  recoveryRun: LeafPhosphor,
  restDay: BedPhosphor,
  crossTraining: BicyclePhosphor,
  // A strength session: weights, bodyweight or a circuit. Its own icon, so it is never mistaken for cross training.
  strength: HandFistPhosphor,
} as const;

/** The icon set, brand-colored by default (see brandIcon.tsx). */
export const icons = Object.fromEntries(
  Object.entries(rawIcons).map(([name, Icon]) => [name, brandIcon(Icon)]),
) as { [Name in keyof typeof rawIcons]: ReturnType<typeof brandIcon> };

export type IconName = keyof typeof icons;

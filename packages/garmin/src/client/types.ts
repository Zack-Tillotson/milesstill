// Types for the 29 schemas in docs/garmin/personal-api.openapi.json, written by hand from that file.
// Every field is optional unless the spec marks it required (none do). Garmin may omit any attribute
// (docs/garmin/README.md, "Coverage"), so the code must treat each field as possibly missing.
//
// Four large schemas (SummarizedActivityDTO, SummaryDTO, SplitSummaryDTO, MinimalSplitSummaryDTO) are typed
// with the fields this package reads plus the ones the product is likely to use. The spec defines more.
// The rest are omitted here, not changed. Unknown fields in a response are ignored at runtime.

export type UUID = { uuid?: string };

export type UnitDTO = { unitKey?: string };

export type TimeZoneUnitDTO = { unitId?: number; unitKey?: string; timeZone?: string };

export type UserInfoDto = {
  userProfilePk?: number;
  displayname?: string;
  fullname?: string;
  profileImageUrlLarge?: string;
  profileImageUrlMedium?: string;
  profileImageUrlSmall?: string;
};

export type VideoGameInfoDTO = {
  name?: string;
  type?: "GENERIC_WIN_LOSS_RESULT" | "GENERIC_PLACEMENT_RESULT" | "SANDBOX" | "MATCH_PLAY" | "BATTLE_ROYALE";
};

export type ApplicationFormatDTO = {
  /** 1 tcx, 2 gpx, 3 deviceXml, 4 hst, 5 axm, 6 kml, 7 fit (per the spec). */
  formatId?: number;
  formatKey?: string;
};

export type ActivityTypeDTO = {
  typeId?: number;
  /** For example "running". A subtype such as "trail_running" has its parent in parentTypeId. */
  typeKey?: string;
  /** 17 means the activity type is a parent. */
  parentTypeId?: number;
};

export type EventTypeDTO = { typeId?: number; typeKey?: string };

export type AccessControlRuleDTO = { typeId?: number; typeKey?: string };

export type SimpleActivityTypeDTO = {
  key?: string;
  /** The key of the parent type. Null or absent for a parent type. */
  parent?: string | null;
};

export type DeviceDisplayUnitsDTO = {
  distanceDisplayMeasure?: string;
  elevationDisplayMeasure?: string;
  speedDisplayMeasure?: string;
  verticalSpeedDisplayMeasure?: string;
};

export type ActivityImageDTO = {
  url?: string;
  smallUrl?: string;
  mediumUrl?: string;
  /** Null when the image URL does not expire. */
  expirationTimestamp?: number | null;
};

export type ActivityCommentDTO = {
  conversationCommentUuid?: string;
  conversationCommentPk?: number;
  conversationUuid?: string;
  activityCommentPk?: number;
  authorSocProfilePk?: number;
  authorDisplayName?: string;
  authorFullName?: string;
  authorUserProfilePk?: number;
  authorImageUrl?: string;
  body?: string;
  activityId?: number;
  activityCommentLikeCount?: number;
  requestorCanEdit?: boolean;
  requestorCanDelete?: boolean;
  authorPro?: boolean;
  /** RFC 3339 date-time. */
  createDate?: string;
  /** RFC 3339 date-time. */
  lastUpdatedDate?: string;
  activityCommentLikedByUser?: boolean;
  activityCommentLikeDisplayNames?: string[];
  activityCommentLikeFullNames?: string[];
  groupPk?: number;
  activityCommentLikeAuthors?: UserInfoDto[];
};

export type CalendarEventInfoDTO = {
  completionTargetValue?: number;
  completionTargetUnitType?: "distance" | "time";
  customGoalValue?: number;
  customGoalUnitType?: "distance" | "time";
};

export type DiveSettingsDTO = {
  name?: string;
  model?: number;
  gfLow?: number;
  gfHigh?: number;
  waterType?: number;
  waterDensity?: number;
  ccrLowSetpointSwitchMode?: number;
  ccrLowSetpoint?: number;
  ccrLowSetpointDepth?: number;
  ccrHighSetpointSwitchMode?: number;
  ccrHighSetpoint?: number;
  ccrHighSetpointDepth?: number;
};

export type DiveGasDTO = {
  heliumContent?: number;
  oxygenContent?: number;
  /** 0 disabled, 1 enabled, 2 backup only. */
  status?: number;
  gasIndex?: number;
  volume?: number;
  volumeUnit?: UnitDTO;
  tankType?: string;
  tankStartingPressure?: number;
  tankStartingPressureUnit?: UnitDTO;
  tankEndingPressure?: number;
  tankEndingPressureUnit?: UnitDTO;
  tankSize?: number;
  tankSizeUnit?: UnitDTO;
  sacRate?: number;
  /** 0 open circuit, 1 closed-circuit diluent. */
  gasMode?: number;
};

export type DiveInfoDTO = {
  weight?: number;
  weightUnit?: UnitDTO;
  exposureSuit?: string;
  suitThickness?: number;
  visibility?: number;
  visibilityUnit?: UnitDTO;
  surfaceCondition?: string;
  current?: string;
  entryType?: string;
  equipments?: string;
  buddy?: string;
  diveSettings?: DiveSettingsDTO;
  diveGases?: DiveGasDTO[];
  totalSurfaceTime?: number;
};

export type EBikeAssistModeInfoDTO = {
  ebikeAssistMode?: number;
  ebikeAssistModeName?: string;
};

export type GradeValueDTO = {
  valueKey?: string;
  scale?:
    | "YDS"
    | "UIAA"
    | "FRENCH"
    | "BRITISH_ADJECTIVAL"
    | "BRITISH_TECHNICAL"
    | "EWBANK"
    | "BRAZILIAN"
    | "SAXON";
};

export type SensorInfoDTO = {
  manufacturer?: string;
  serialNumber?: number;
  sku?: string;
  fitProductNumber?: number;
  sourceType?: string;
  antplusDeviceType?: string;
  localDeviceType?: string;
  bodyLocation?: string;
  softwareVersion?: number;
  batteryStatus?: string;
  bleDeviceType?: string;
  productName?: string;
  batteryLevel?: number;
};

export type MetadataDTO = {
  isOriginal?: boolean;
  fileFormat?: ApplicationFormatDTO;
  lastUpdateDate?: string;
  uploadedDate?: string;
  videoUrl?: string | null;
  userInfoDto?: UserInfoDto;
  childIds?: number[];
  childActivityTypes?: string[];
  sensors?: SensorInfoDTO[];
  activityImages?: ActivityImageDTO[];
  manufacturer?: string;
  lapCount?: number;
  eBikeMaxAssistModes?: number;
  eBikeBatteryUsage?: number;
  eBikeBatteryRemaining?: number;
  eBikeAssistModeInfoDTOList?: EBikeAssistModeInfoDTO[];
  hasRunPowerWindData?: boolean | null;
  calendarEventInfo?: CalendarEventInfoDTO;
  isWheelchair?: boolean;
  specializedWorkoutCategories?: string[];
  hasMultiDayActivities?: boolean;
  personalRecord?: boolean;
  gcj02?: boolean;
  runPowerWindDataEnabled?: boolean;
  trimmed?: boolean;
  manualActivity?: boolean;
  elevationCorrected?: boolean;
  autoCalcCalories?: boolean;
  favorite?: boolean;
};

/** Typed fields of MinimalSplitSummaryDTO. The spec defines more. */
export type MinimalSplitSummaryDTO = {
  noOfSplits?: number;
  maxGradeValue?: GradeValueDTO;
  totalAscent?: number;
  duration?: number;
  splitType?:
    | "PACE_PRO_SPLIT"
    | "ASCENT_SPLIT"
    | "DESCENT_SPLIT"
    | "INTERVAL_ACTIVE"
    | "INTERVAL_REST"
    | "INTERVAL_WARMUP"
    | "INTERVAL_COOLDOWN"
    | "INTERVAL_RECOVERY";
  maxElevationGain?: number;
  averageElevationGain?: number;
  maxDistance?: number;
  distance?: number;
  averageSpeed?: number;
  maxSpeed?: number;
  elevationLoss?: number;
  maxDuration?: number;
};

/** Typed fields of SplitSummaryDTO (interval and lap level). The spec defines more. */
export type SplitSummaryDTO = {
  startTimeLocal?: string;
  startTimeGMT?: string;
  startLatitude?: number;
  startLongitude?: number;
  distance?: number;
  duration?: number;
  movingDuration?: number;
  elapsedDuration?: number;
  elevationGain?: number;
  elevationLoss?: number;
  averageSpeed?: number;
  averageMovingSpeed?: number;
  maxSpeed?: number;
  calories?: number;
  averageHR?: number;
  maxHR?: number;
  minHR?: number;
  averageRunCadence?: number;
  maxRunCadence?: number;
  averagePower?: number;
  maxPower?: number;
  normalizedPower?: number;
  groundContactTime?: number;
  strideLength?: number;
  verticalOscillation?: number;
  trainingEffect?: number;
  anaerobicTrainingEffect?: number;
  trainingStressScore?: number;
  intensityFactor?: number;
  moderateIntensityMinutes?: number;
  vigorousIntensityMinutes?: number;
  /** Interval type. INTERVAL_ACTIVE, INTERVAL_REST and so on. */
  splitType?: MinimalSplitSummaryDTO["splitType"];
  messageIndex?: number;
  noOfSplits?: number;
  targetDuration?: number;
  targetDistance?: number;
  targetAverageSpeed?: number;
};

export type AerobicTrainingEffectMessage =
  | "MINOR_AEROBIC_BENEFIT_0"
  | "MAINTAINING_AEROBIC_FITNESS_1"
  | "IMPROVING_AEROBIC_FITNESS_2"
  | "HIGHLY_IMPROVING_AEROBIC_FITNESS_3"
  | "OVERREACHING_4"
  | "RECOVERY_5"
  | "MINOR_AEROBIC_BENEFIT_6"
  | "MAINTAINING_AEROBIC_BASE_7";

export type AnaerobicTrainingEffectMessage =
  | "NO_ANAEROBIC_BENEFIT_0"
  | "MAINTAINING_ANAEROBIC_BASE_1"
  | "IMPROVING_ANAEROBIC_BASE_2"
  | "HIGHLY_IMPROVING_ANAEROBIC_CAPACITY_AND_POWER_3"
  | "OVERREACHING_4"
  | "MINOR_FAST_FORCE_BENEFIT_5"
  | "MAINTAINING_FAST_FORCE_PRODUCTION_6"
  | "MAINTAINING_ANAEROBIC_POWER_7";

export type SummaryDTO = {
  startTimeLocal?: string;
  startTimeGMT?: string;
  startLatitude?: number;
  startLongitude?: number;
  /** Meters. */
  distance?: number;
  /** Seconds. */
  duration?: number;
  movingDuration?: number;
  elapsedDuration?: number;
  elevationGain?: number;
  elevationLoss?: number;
  maxElevation?: number;
  minElevation?: number;
  avgElevation?: number;
  averageSpeed?: number;
  averageMovingSpeed?: number;
  maxSpeed?: number;
  calories?: number;
  bmrCalories?: number;
  averageHR?: number;
  maxHR?: number;
  minHR?: number;
  averageRunCadence?: number;
  maxRunCadence?: number;
  averagePower?: number;
  maxPower?: number;
  normalizedPower?: number;
  groundContactTime?: number;
  strideLength?: number;
  verticalOscillation?: number;
  trainingEffect?: number;
  anaerobicTrainingEffect?: number;
  aerobicTrainingEffectMessage?: AerobicTrainingEffectMessage;
  anaerobicTrainingEffectMessage?: AnaerobicTrainingEffectMessage;
  trainingStressScore?: number;
  intensityFactor?: number;
  activityTrainingLoad?: number;
  moderateIntensityMinutes?: number;
  vigorousIntensityMinutes?: number;
  averageTemperature?: number;
  perceivedWorkoutEffort?: number;
};

export type SummarizedDiveGasDTO = {
  heliumContent?: number;
  oxygenContent?: number;
  gasIndex?: number;
  gasMode?: number;
};

export type SummarizedDiveInfoDTO = {
  weight?: number;
  weightUnit?: UnitDTO;
  visibility?: number;
  visibilityUnit?: UnitDTO;
  surfaceCondition?: string;
  current?: string;
  waterType?: number;
  waterDensity?: number;
  summarizedDiveGases?: SummarizedDiveGasDTO[];
  totalSurfaceTime?: number;
};

export type SummarizedExerciseSet = {
  category?: string;
  subCategory?: string;
  reps?: number;
  /** Grams multiplied by repetitions, summed across the sets. */
  volume?: number;
  /** Milliseconds. */
  duration?: number;
  sets?: number;
  /** Grams. */
  maxWeight?: number;
  peakPower?: number;
  concentricMeanVelocity?: number;
};

/**
 * `SummarizedActivityDTO`: one item from the activity search. Durations are seconds, distances are meters,
 * and startTimeLocal is "yyyy-MM-dd HH:mm:ss" in the activity's own time zone (no offset).
 * Typed fields are the ones this package reads plus the training metrics of FR-015. The spec defines more.
 */
export type SummarizedActivityDTO = {
  activityId?: number;
  activityName?: string;
  description?: string;
  startTimeLocal?: string;
  startTimeGMT?: string;
  activityType?: ActivityTypeDTO;
  eventType?: EventTypeDTO;
  isFavorite?: boolean;
  isPR?: boolean;
  isParent?: boolean;
  parentId?: number;
  distance?: number;
  duration?: number;
  elapsedDuration?: number;
  movingDuration?: number;
  elevationGain?: number;
  elevationLoss?: number;
  averageSpeed?: number;
  maxSpeed?: number;
  startLatitude?: number;
  startLongitude?: number;
  calories?: number;
  averageHR?: number;
  maxHR?: number;
  averageRunningCadenceInStepsPerMinute?: number;
  maxRunningCadenceInStepsPerMinute?: number;
  avgPower?: number;
  maxPower?: number;
  normPower?: number;
  aerobicTrainingEffect?: number;
  anaerobicTrainingEffect?: number;
  aerobicTrainingEffectMessage?: string;
  anaerobicTrainingEffectMessage?: string;
  trainingStressScore?: number;
  intensityFactor?: number;
  activityTrainingLoad?: number;
  moderateIntensityMinutes?: number;
  vigorousIntensityMinutes?: number;
  /** Seconds in heart-rate zone 1 to 5. Zone 1 is the easiest. */
  hrTimeInZone_1?: number;
  hrTimeInZone_2?: number;
  hrTimeInZone_3?: number;
  hrTimeInZone_4?: number;
  hrTimeInZone_5?: number;
  /** Epoch milliseconds for the activity start. */
  beginTimestamp?: number;
  lapCount?: number;
  manufacturer?: string;
  locationName?: string;
  summarizedDiveInfo?: SummarizedDiveInfoDTO;
  summarizedExerciseSets?: SummarizedExerciseSet[];
  /** Strength totals for a strength session (D-123). */
  totalSets?: number;
  activeSets?: number;
  totalReps?: number;
  parent?: boolean;
  decoDive?: boolean;
  manualActivity?: boolean;
  favorite?: boolean;
  pr?: boolean;
  endTimeGMT?: string;
};

/** `ActivitySummaryDTO`: the detail response for one activity. */
export type ActivitySummaryDTO = {
  activityId?: number;
  activityUUID?: UUID;
  activityName?: string;
  description?: string;
  userProfileId?: number;
  parentId?: number;
  parentName?: string;
  isMultiSportParent?: boolean;
  activityTypeDTO?: ActivityTypeDTO;
  eventTypeDTO?: EventTypeDTO;
  accessControlRuleDTO?: AccessControlRuleDTO;
  timeZoneUnitDTO?: TimeZoneUnitDTO;
  metadataDTO?: MetadataDTO;
  summaryDTO?: SummaryDTO;
  locationName?: string;
  diveInfo?: DiveInfoDTO;
  splitSummaries?: SplitSummaryDTO[];
  videoGameInfo?: VideoGameInfoDTO;
  deviceDisplayUnitsDTO?: DeviceDisplayUnitsDTO;
};

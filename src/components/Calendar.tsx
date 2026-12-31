// Tremor Raw Calendar [v0.0.4]

"use client"

import {
  RiArrowLeftDoubleLine,
  RiArrowLeftSLine,
  RiArrowRightDoubleLine,
  RiArrowRightSLine,
} from "@remixicon/react"
import {
  addDays,
  addYears,
  differenceInCalendarDays,
  endOfMonth,
  format,
  isAfter,
  isBefore,
  isSameDay,
  startOfDay,
  startOfMonth,
  subDays,
  type Locale,
} from "date-fns"
import * as React from "react"
import {
  DayPicker,
  useDayPicker,
  type DateRange,
  type DayButtonProps,
  type DayPickerProps,
  type Matcher,
  type MonthCaptionProps,
  type PropsBase,
  type PropsRange,
  type PropsSingle,
} from "react-day-picker"

import { cx, focusRing } from "@/lib/utils"

interface NavigationButtonProps extends React.HTMLAttributes<HTMLButtonElement> {
  onClick: () => void
  icon: React.ElementType
  disabled?: boolean
}

const NavigationButton = React.forwardRef<
  HTMLButtonElement,
  NavigationButtonProps
>(
  (
    { onClick, icon, disabled, ...props }: NavigationButtonProps,
    forwardedRef,
  ) => {
    const Icon = icon
    return (
      <button
        ref={forwardedRef}
        type="button"
        disabled={disabled}
        className={cx(
          "flex size-8 shrink-0 items-center justify-center rounded-sm border p-1 outline-hidden transition select-none sm:size-[30px]",
          // text color
          "text-gray-600 hover:text-gray-800",
          "dark:text-gray-400 dark:hover:text-gray-200",
          // border color
          "border-gray-300 dark:border-gray-800",
          // background color
          "hover:bg-gray-50 active:bg-gray-100",
          "dark:hover:bg-gray-900 dark:active:bg-gray-800",
          // disabled
          "disabled:pointer-events-none",
          "disabled:border-gray-200 dark:disabled:border-gray-800",
          "disabled:text-gray-400 dark:disabled:text-gray-600",
          focusRing,
        )}
        onClick={onClick}
        {...props}
      >
        <Icon className="size-full shrink-0" />
      </button>
    )
  },
)

NavigationButton.displayName = "NavigationButton"

type OmitKeys<T, K extends keyof T> = {
  [P in keyof T as P extends K ? never : P]: T[P]
}

type KeysToOmit = "showWeekNumber" | "captionLayout" | "mode" | "required"

// Navigation bounds as named in react-day-picker v8. They are mapped to
// `startMonth` / `endMonth` and to disabled days below.
type BoundsProps = {
  fromYear?: number
  toYear?: number
  fromMonth?: Date
  toMonth?: Date
  fromDate?: Date
  toDate?: Date
}

type SharedProps = OmitKeys<PropsBase, KeysToOmit> &
  BoundsProps & { required?: boolean }

type SingleProps = SharedProps & OmitKeys<PropsSingle, "mode" | "required">
type RangeProps = SharedProps & OmitKeys<PropsRange, "mode" | "required">

type CalendarProps =
  | ({
      mode: "single"
    } & SingleProps)
  | ({
      mode?: undefined
    } & SingleProps)
  | ({
      mode: "range"
    } & RangeProps)

// Range selection as in react-day-picker v8: the first click starts an open
// range, and clicking the start of a complete range clears it.
const addToRange = (
  day: Date,
  range: DateRange | undefined,
): DateRange | undefined => {
  const { from, to } = range ?? {}
  if (from && to) {
    if (isSameDay(to, day) && isSameDay(from, day)) return undefined
    if (isSameDay(to, day)) return { from: to, to: undefined }
    if (isSameDay(from, day)) return undefined
    if (isAfter(from, day)) return { from: day, to }
    return { from, to: day }
  }
  if (to) {
    return isAfter(day, to) ? { from: to, to: day } : { from: day, to }
  }
  if (from) {
    return isBefore(day, from) ? { from: day, to: from } : { from, to: day }
  }
  return { from: day, to: undefined }
}

// react-day-picker v8 enforced `min` and `max` by disabling the days that
// would break them. v10 checks them inside its own range selection, which
// `addToRange` replaces, so the days are disabled here as well.
const getRangeLimitMatchers = (
  range: DateRange | undefined,
  min = 0,
  max = 0,
): Matcher[] => {
  const { from, to } = range ?? {}
  const anchor = from ?? to
  if (!anchor) return []
  const matchers: Matcher[] = []
  if (min > 1) {
    matchers.push(
      from && to
        ? { after: from, before: addDays(from, min - 1) }
        : { after: subDays(anchor, min - 1), before: addDays(anchor, min - 1) },
    )
  }
  if (max > 0) {
    const offset =
      from && to ? max - (differenceInCalendarDays(to, from) + 1) : max - 1
    matchers.push(
      { before: subDays(from ?? anchor, offset) },
      { after: addDays(to ?? anchor, offset) },
    )
  }
  return matchers
}

type CalendarContextValue = {
  enableYearNavigation: boolean
  fromDate?: Date
  toDate?: Date
}

const CalendarContext = React.createContext<CalendarContextValue>({
  enableYearNavigation: false,
})

const Caption = ({ calendarMonth, displayIndex }: MonthCaptionProps) => {
  const { goToMonth, nextMonth, previousMonth, months, dayPickerProps } =
    useDayPicker()
  const { enableYearNavigation, fromDate, toDate } =
    React.useContext(CalendarContext)
  const { numberOfMonths = 1, disableNavigation, locale } = dayPickerProps

  const currentMonth = months[0].date
  const isFirst = displayIndex === 0
  const isLast = displayIndex === months.length - 1

  const hideNextButton = numberOfMonths > 1 && (isFirst || !isLast)
  const hidePreviousButton = numberOfMonths > 1 && (isLast || !isFirst)

  const goToPreviousYear = () => {
    const targetMonth = addYears(currentMonth, -1)
    if (
      previousMonth &&
      (!fromDate || targetMonth.getTime() >= fromDate.getTime())
    ) {
      goToMonth(targetMonth)
    }
  }

  const goToNextYear = () => {
    const targetMonth = addYears(currentMonth, 1)
    if (nextMonth && (!toDate || targetMonth.getTime() <= toDate.getTime())) {
      goToMonth(targetMonth)
    }
  }

  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-1">
        {enableYearNavigation && !hidePreviousButton && (
          <NavigationButton
            disabled={
              disableNavigation ||
              !previousMonth ||
              (fromDate &&
                addYears(currentMonth, -1).getTime() < fromDate.getTime())
            }
            aria-label="Go to previous year"
            onClick={goToPreviousYear}
            icon={RiArrowLeftDoubleLine}
          />
        )}
        {!hidePreviousButton && (
          <NavigationButton
            disabled={disableNavigation || !previousMonth}
            aria-label="Go to previous month"
            onClick={() => previousMonth && goToMonth(previousMonth)}
            icon={RiArrowLeftSLine}
          />
        )}
      </div>

      <div
        role="presentation"
        aria-live="polite"
        className="text-sm font-medium text-gray-900 capitalize tabular-nums dark:text-gray-50"
      >
        {format(calendarMonth.date, "LLLL yyy", {
          locale: locale as Locale | undefined,
        })}
      </div>

      <div className="flex items-center gap-1">
        {!hideNextButton && (
          <NavigationButton
            disabled={disableNavigation || !nextMonth}
            aria-label="Go to next month"
            onClick={() => nextMonth && goToMonth(nextMonth)}
            icon={RiArrowRightSLine}
          />
        )}
        {enableYearNavigation && !hideNextButton && (
          <NavigationButton
            disabled={
              disableNavigation ||
              !nextMonth ||
              (toDate && addYears(currentMonth, 1).getTime() > toDate.getTime())
            }
            aria-label="Go to next year"
            onClick={goToNextYear}
            icon={RiArrowRightDoubleLine}
          />
        )}
      </div>
    </div>
  )
}

const DayButton = ({
  day: _day,
  modifiers,
  className,
  children,
  ...props
}: DayButtonProps) => {
  const buttonRef = React.useRef<HTMLButtonElement>(null)
  const {
    selected,
    today,
    disabled,
    outside,
    focused,
    range_start,
    range_middle,
    range_end,
  } = modifiers

  React.useEffect(() => {
    if (focused) buttonRef.current?.focus()
  }, [focused])

  return (
    <button
      ref={buttonRef}
      {...props}
      className={cx(
        "relative",
        className,
        outside && "text-gray-400 dark:text-gray-600",
        today && "font-semibold",
        selected && [
          "rounded-sm",
          "bg-indigo-600 text-gray-50 hover:bg-indigo-600",
          "dark:bg-indigo-500 dark:text-gray-50 dark:hover:bg-indigo-500",
        ],
        range_end && "rounded-l-none rounded-r!",
        range_middle && [
          "rounded-none!",
          "bg-gray-100! text-gray-900!",
          "dark:bg-gray-900! dark:text-gray-50!",
        ],
        range_start && "rounded-l! rounded-r-none",
        disabled &&
          "text-gray-300! line-through disabled:hover:bg-transparent dark:text-gray-700!",
      )}
    >
      {children}
      {today && (
        <span
          className={cx(
            "absolute inset-x-1/2 bottom-1.5 h-0.5 w-4 -translate-x-1/2 rounded-[2px]",
            {
              "bg-blue-500 dark:bg-blue-500": !selected,
              "bg-white! dark:bg-gray-950!": selected,
              "bg-gray-400! dark:bg-gray-600!": selected && range_middle,
              "bg-gray-400 text-gray-400 dark:bg-gray-400 dark:text-gray-600":
                disabled,
            },
          )}
        />
      )}
    </button>
  )
}

const Calendar = ({
  mode = "single",
  weekStartsOn = 1,
  numberOfMonths = 1,
  enableYearNavigation = false,
  disabled,
  fromYear,
  toYear,
  fromMonth,
  toMonth,
  fromDate: fromDateProp,
  toDate: toDateProp,
  startMonth,
  endMonth,
  locale,
  className,
  classNames,
  ...props
}: CalendarProps & { enableYearNavigation?: boolean }) => {
  // Same precedence as react-day-picker v8: month, then year, then date.
  const from = fromMonth
    ? startOfMonth(fromMonth)
    : fromYear
      ? new Date(fromYear, 0, 1)
      : fromDateProp
  const to = toMonth
    ? endOfMonth(toMonth)
    : toYear
      ? new Date(toYear, 11, 31)
      : toDateProp
  const fromDate = from ? startOfDay(from) : undefined
  const toDate = to ? startOfDay(to) : undefined

  // In range mode, apply the v8 selection rule to the controlled value.
  const {
    selected: selectedRange,
    onSelect: onSelectRange,
    min,
    max,
  } = props as RangeProps
  const rangeSelectProps: Pick<RangeProps, "onSelect"> =
    mode === "range" && onSelectRange
      ? {
          onSelect: (_range, triggerDate, modifiers, e) =>
            onSelectRange(
              addToRange(triggerDate, selectedRange),
              triggerDate,
              modifiers,
              e,
            ),
        }
      : {}

  const disabledMatchers: Matcher[] = [
    ...(Array.isArray(disabled)
      ? disabled
      : disabled !== undefined
        ? [disabled]
        : []),
    ...(fromDate ? [{ before: fromDate }] : []),
    ...(toDate ? [{ after: toDate }] : []),
    ...(mode === "range" ? getRangeLimitMatchers(selectedRange, min, max) : []),
  ]

  return (
    <CalendarContext.Provider
      value={{ enableYearNavigation, fromDate, toDate }}
    >
      <DayPicker
        mode={mode}
        weekStartsOn={weekStartsOn}
        numberOfMonths={numberOfMonths}
        locale={locale}
        showOutsideDays={numberOfMonths === 1 ? true : false}
        hideNavigation
        startMonth={fromDate ?? startMonth}
        endMonth={toDate ?? endMonth}
        disabled={disabledMatchers.length > 0 ? disabledMatchers : undefined}
        className={cx(className)}
        classNames={{
          months: "flex space-y-0",
          month: "space-y-4 p-3",
          month_grid: "w-full border-collapse space-y-1",
          weekday:
            "w-9 font-medium text-sm sm:text-xs text-center text-gray-400 dark:text-gray-600 pb-2",
          week: "w-full mt-0.5",
          day: cx(
            "relative p-0 text-center focus-within:relative",
            "text-gray-900 dark:text-gray-50",
          ),
          day_button: cx(
            "size-9 rounded-sm text-sm text-gray-900 focus:z-10 dark:text-gray-50",
            "hover:bg-gray-200 dark:hover:bg-gray-700",
            focusRing,
          ),
          ...classNames,
        }}
        components={{
          MonthCaption: Caption,
          DayButton,
        }}
        {...({ ...props, ...rangeSelectProps } as DayPickerProps)}
      />
    </CalendarContext.Provider>
  )
}

Calendar.displayName = "Calendar"

export { Calendar, type Matcher }

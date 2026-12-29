package mist.apple.design

import java.time.LocalDate
import java.time.YearMonth

/** Pure helpers shared by native controls. API 26+ or Android core-library desugaring. */
data class MistAppleTreeOption(val id: String, val title: String, val children: List<MistAppleTreeOption> = emptyList(), val enabled: Boolean = true)
data class MistAppleDateRange(val start: LocalDate? = null, val end: LocalDate? = null)
data class MistAppleCalendarCell(val date: LocalDate?)
object MistAppleMobileModels {
    fun step(value: Int, delta: Int, minimum: Int, maximum: Int): Int {
        require(minimum <= maximum)
        return (value.toLong() + delta.toLong()).coerceIn(minimum.toLong(), maximum.toLong()).toInt()
    }

    fun limitCodePoints(value: String, maximum: Int): String { require(maximum >= 0); val safe = value.codePointCount(0, value.length).coerceAtMost(maximum); return value.substring(0, value.offsetByCodePoints(0, safe)) }

    fun passcode(value: String, length: Int): String = value.filter { it in '0'..'9' }.take(length.coerceIn(1, 16))

    fun pickDate(range: MistAppleDateRange, date: LocalDate, minimum: LocalDate?, maximum: LocalDate?): MistAppleDateRange {
        if ((minimum != null && date < minimum) || (maximum != null && date > maximum)) return range
        val start = range.start
        return if (start == null || range.end != null || date < start) MistAppleDateRange(date)
        else MistAppleDateRange(start, date)
    }

    fun monthCells(month: YearMonth, weekStartsOn: Int = 1): List<MistAppleCalendarCell> {
        require(weekStartsOn in 1..7)
        val offset = (month.atDay(1).dayOfWeek.value - weekStartsOn + 7) % 7
        val count = ((offset + month.lengthOfMonth() + 6) / 7) * 7
        return List(count) { index ->
            val day = index - offset + 1
            MistAppleCalendarCell(if (day in 1..month.lengthOfMonth()) month.atDay(day) else null)
        }
    }

    fun validPath(roots: List<MistAppleTreeOption>, path: List<String>): List<String> {
        val valid = mutableListOf<String>()
        var level = roots
        for (id in path) {
            val found = level.firstOrNull { it.id == id && it.enabled } ?: break
            valid += id
            level = found.children
        }
        return valid
    }

    fun optionsAt(roots: List<MistAppleTreeOption>, path: List<String>): List<MistAppleTreeOption> {
        var level = roots
        for (id in path) level = level.firstOrNull { it.id == id && it.enabled }?.children ?: return emptyList()
        return level
    }
}
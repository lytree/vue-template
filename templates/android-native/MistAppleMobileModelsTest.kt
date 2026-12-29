package mist.apple.design
import java.time.LocalDate
import java.time.YearMonth
fun main() {
    var n = 0
    fun expect(value: Boolean) { check(value); n++ }
    val m = MistAppleMobileModels
    expect(m.step(4, 2, 0, 5) == 5)
    expect(m.step(1, -4, 0, 5) == 0)
    expect(m.step(Int.MAX_VALUE, 1, Int.MIN_VALUE, Int.MAX_VALUE) == Int.MAX_VALUE)
    expect(m.step(Int.MIN_VALUE, -1, Int.MIN_VALUE, Int.MAX_VALUE) == Int.MIN_VALUE)
    expect(runCatching { m.step(5,1,6,5) }.isFailure)
    expect(m.passcode("1a2 3四456789", 6) == "123456")
    expect(m.passcode("１23", 6) == "23")
    expect(m.passcode("123", 0) == "1")
    expect(m.limitCodePoints("a😀中", 2) == "a😀")
    expect(m.limitCodePoints("😀", 0) == "")
    val d1 = LocalDate.parse("2026-12-28")
    val d2 = d1.plusDays(2)
    val d3 = d2.plusDays(1)
    expect(m.pickDate(MistAppleDateRange(), d1, null, null) == MistAppleDateRange(d1))
    expect(m.pickDate(MistAppleDateRange(d1), d2, null, null) == MistAppleDateRange(d1,d2))
    expect(m.pickDate(MistAppleDateRange(d1,d2), d3, null, null) == MistAppleDateRange(d3))
    expect(m.pickDate(MistAppleDateRange(d2), d1, null, null) == MistAppleDateRange(d1))
    expect(m.pickDate(MistAppleDateRange(d1), d3, d1,d2) == MistAppleDateRange(d1))
    expect(m.pickDate(MistAppleDateRange(), d1, d2,null) == MistAppleDateRange())
    val cells = m.monthCells(YearMonth.parse("2024-02"), 1)
    expect(cells.mapNotNull { it.date }.size == 29)
    expect(cells.take(3).all { it.date == null })
    expect(cells.size == 35)
    expect(m.monthCells(YearMonth.parse("2026-02"), 7).size == 28)
    expect(runCatching { m.monthCells(YearMonth.parse("2026-02"), 0) }.isFailure)
    val roots = listOf(MistAppleTreeOption("z", "浙江", listOf(MistAppleTreeOption("h","杭州"),MistAppleTreeOption("n","宁波",enabled=false))), MistAppleTreeOption("x","禁用", enabled=false))
    expect(m.validPath(roots,listOf("z","h")) == listOf("z","h"))
    expect(m.validPath(roots,listOf("z","n","x")) == listOf("z"))
    expect(m.validPath(roots,listOf("x")) == emptyList<String>())
    expect(m.optionsAt(roots, listOf("z")).size == 2)
    expect(m.optionsAt(roots, listOf("z","n")).isEmpty())
    expect(m.optionsAt(roots, listOf("z","h")).isEmpty())
    println("PASS $n/$n pure mobile component model assertions")
}
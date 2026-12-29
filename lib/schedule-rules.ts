export type ScheduleRule = {
  first_day: string;
  last_day: string | null;
  weekdays: number[];
  from_time: string;
  to_time: string;
  excluded_dates: string[];
};

export type RuleRecord = ScheduleRule & { id: string; professional_key: string; title: string };

export function ruleBlock(row: RuleRecord, professional: string) {
  const {id, professional_key: professionalId, title, ...rule} = row;
  return {
    id, professionalId, professional, title, rule, isAllDay: false,
    startsAt: rule.first_day + "T" + rule.from_time,
    endsAt: rule.first_day + "T" + rule.to_time,
  };
}

export function validDay(day: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const date = new Date(day + "T12:00:00Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0,10) === day;
}

export function ruleApplies(rule: ScheduleRule, day: string) {
  return day >= rule.first_day && (!rule.last_day || day <= rule.last_day)
    && rule.weekdays.includes(new Date(day + "T12:00:00Z").getUTCDay())
    && !rule.excluded_dates.includes(day);
}

type Interval = {startsAt:string; endsAt:string; professionalId:string|null};

// A reservation already in the calendar takes visual precedence. If cancelled,
// the protected time reappears automatically, unless that day was released.
export function dailyBlocks<T extends Interval & {rule?:ScheduleRule}>(
  day:string, blocks:T[], visits:Interval[],
):T[] {
  const single = blocks.filter(b=>!b.rule && b.startsAt < day+"T24:00:00" && b.endsAt > day+"T00:00:00");
  const visible = [...single];
  for (const block of blocks) {
    if (!block.rule || !ruleApplies(block.rule,day)) continue;
    let parts:T[] = [{...block,startsAt:day+"T"+block.rule.from_time,endsAt:day+"T"+block.rule.to_time}];
    for (const busy of [...visits,...visible]) {
      if (busy.professionalId && busy.professionalId !== block.professionalId) continue;
      parts = parts.flatMap(part=>{
        if (busy.endsAt<=part.startsAt || busy.startsAt>=part.endsAt) return [part];
        const remaining:T[] = [];
        if (busy.startsAt>part.startsAt) remaining.push({...part,endsAt:busy.startsAt});
        if (busy.endsAt<part.endsAt) remaining.push({...part,startsAt:busy.endsAt});
        return remaining;
      });
    }
    visible.push(...parts);
  }
  return visible;
}

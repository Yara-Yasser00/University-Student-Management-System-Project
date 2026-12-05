import { withPermissionSentence } from '../../../core/api/permission-sentences';
import { Component, computed, inject, signal } from '@angular/core';
import { Observable, forkJoin } from 'rxjs';
import {
  LucideAlertTriangle,
  LucideCalendarClock,
  LucideCheckCircle2,
  LucideChevronDown,
  LucideChevronRight,
  LucidePlus,
  LucideSave,
  LucideSend,
  LucideTrash2,
} from '@lucide/angular';
import {
  ACADEMIC_LEVEL_ORDER,
  AcademicLevel,
  CollegeSchedule,
  InstructorLookup,
  RoomLookup,
  ScheduleCourse,
  ScheduleGroup,
  ScheduleGroupUpdate,
  ScheduleOffering,
  ScheduleOfferingUpdate,
  TeachingAssistantLookup,
  WeekDay,
  termLabel,
} from '../../../models';
import { Confirm } from '../../../shared/confirm/confirm';
import { EmptyState } from '../../../shared/empty-state/empty-state';
import { Field } from '../../../shared/field/field';
import { shortTime } from '../../../shared/format/portal-format';
import { Notice } from '../../../shared/notice/notice';
import { PageHeading, PageHeadingAction } from '../../../shared/page-heading/page-heading';
import { StatusPill } from '../../../shared/status-pill/status-pill';
import { Timetable, TimetableEvent } from '../../../shared/timetable/timetable';
import { dayName } from '../../student/student-format';
import { CollegeAdminService } from '../college-admin.service';
import { injectCollegeName } from '../college-context';
import {
  ALL_CHANGES_SAVED,
  SCHEDULE_DAYS,
  SCHEDULE_START_TIMES,
  countText,
  durationText,
  eligibleInstructors,
  firstFreeGroupSlot,
  firstFreeLectureSlot,
  groupCountText,
  lectureSlot,
  lectureStartTimes,
  loadError,
  plusHours,
  scheduleStatusClass,
  scheduleStatusText,
  scheduleWriteError,
  writeError,
} from '../college-format';

export const SCHEDULE_DESCRIPTION = 'Assign instructors, lecture times and section or lab groups for each level. Lecture length follows the course credit hours; groups last 2 hours.';
export const SCHEDULE_LOAD_ERROR = 'Cannot load the lecture schedule. Try again in a moment.';
export const SCHEDULE_ACTION_ERROR = 'Could not save this change. Try again in a moment.';
export function removeGroupText(courseCode: string, group: Pick<ScheduleGroup, 'groupType' | 'groupNumber'>): { title: string; body: string } {
  const name = `${courseCode} ${group.groupType} ${group.groupNumber}`;
  return { title: `Remove ${name}?`, body: `Students who chose ${name} will lose it and must choose another group.` };
}

export const PUBLISH_BODY = (level: string) => `${level} students will see these lectures and groups in Course Registration, and instructors will see their lectures in their schedules.`;

type LectureField = 'instructor' | 'day' | 'start' | 'room';
type GroupField = 'ta' | 'day' | 'start' | 'room';

export function lectureUpdate(offering: ScheduleOffering, field: LectureField, value: string): ScheduleOfferingUpdate {
  const body: ScheduleOfferingUpdate = { instructorStaffID: offering.instructorStaffID, lectureDay: offering.day, lectureStart: offering.startTime, lectureRoomCode: offering.roomCode };
  if (field === 'instructor') body.instructorStaffID = Number(value);
  if (field === 'day') body.lectureDay = value as WeekDay;
  if (field === 'start') body.lectureStart = `${value}:00`;
  if (field === 'room') body.lectureRoomCode = value;
  return body;
}

export function groupUpdate(group: ScheduleGroup, field: GroupField | 'seats', value: string): ScheduleGroupUpdate {
  const body: ScheduleGroupUpdate = { taStaffID: group.taStaffID, day: group.day, startTime: group.startTime, roomCode: group.roomCode, seatCapacity: group.seatCapacity };
  if (field === 'ta') body.taStaffID = Number(value);
  if (field === 'day') body.day = value as WeekDay;
  if (field === 'start') body.startTime = `${value}:00`;
  if (field === 'room') body.roomCode = value;
  if (field === 'seats') body.seatCapacity = Number(value);
  return body;
}

export function scheduleEvents(courses: readonly ScheduleCourse[]): TimetableEvent[] {
  return courses.flatMap((course) => {
    const offering = course.offering;
    if (!offering) return [];
    const base = { courseCode: course.courseCode, courseName: course.courseName };
    return [
      { ...base, type: 'Lecture' as const, day: dayName(offering.day), start: shortTime(offering.startTime), end: shortTime(offering.endTime), instructor: offering.instructorName, room: offering.roomCode },
      ...offering.groups.map((group) => ({
        ...base, type: group.groupType, group: group.groupNumber, day: dayName(group.day), start: shortTime(group.startTime), end: shortTime(group.endTime), instructor: group.taName, room: group.roomCode,
      })),
    ];
  });
}

@Component({
  selector: 'app-college-lecture-schedule-page',
  imports: [
    PageHeading, PageHeadingAction, StatusPill, EmptyState, Field, Timetable, Notice, Confirm,
    LucideSave, LucideSend, LucidePlus, LucideChevronDown, LucideChevronRight, LucideTrash2, LucideCheckCircle2, LucideAlertTriangle,
  ],
  templateUrl: './college-lecture-schedule.page.html',
  styles: ':host { display: contents; }',
})
export class CollegeLectureSchedulePage {
  private readonly service = inject(CollegeAdminService);
  private readonly collegeName = injectCollegeName();

  protected readonly description = SCHEDULE_DESCRIPTION;
  protected readonly hoursText = durationText;
  protected readonly levels = ACADEMIC_LEVEL_ORDER;
  protected readonly days = SCHEDULE_DAYS;
  protected readonly groupStarts = SCHEDULE_START_TIMES;
  protected readonly emptyIcon = LucideCalendarClock;
  protected readonly dayName = dayName;
  protected readonly short = shortTime;

  protected readonly level = signal<AcademicLevel>('Junior');
  protected readonly data = signal<CollegeSchedule | null>(null);
  protected readonly instructors = signal<InstructorLookup[]>([]);
  protected readonly rooms = signal<RoomLookup[]>([]);
  protected readonly assistants = signal<TeachingAssistantLookup[]>([]);
  protected readonly loading = signal(false);
  protected readonly error = signal('');
  protected readonly openCourse = signal<number | null>(null);
  protected readonly info = signal('');
  protected readonly notice = signal('');
  protected readonly confirmPublish = signal(false);
  private firstLoad = true;
  private requestNumber = 0;

  protected readonly eyebrow = computed(() => {
    const data = this.data();
    return [this.collegeName(), data ? termLabel(data.term) : ''].filter(Boolean).join(' · ');
  });
  protected readonly tabs = computed(() => {
    const statuses = this.data()?.levelStatuses ?? [];
    return this.levels.map((level) => {
      const status = statuses.find((item) => item.level === level)?.status ?? null;
      return { level, active: level === this.level(), text: status ? scheduleStatusText(status) : '', cls: status ? scheduleStatusClass(status) : '' };
    });
  });
  protected readonly rows = computed(() =>
    (this.data()?.courses ?? []).map((course) => {
      const offering = course.offering;
      return {
        course,
        code: course.courseCode.replace(' ', '-'),
        meta: offering ? `${offering.instructorName} · ${lectureSlot(offering.day, offering.startTime, offering.endTime)} · ${groupCountText(course.activityType, offering.groups.length)}` : '',
        instructors: offering ? this.instructorOptions(course, offering) : [],
        starts: offering ? this.withCurrent(lectureStartTimes(course.creditHours), shortTime(offering.startTime)) : [],
        rooms: offering ? this.roomOptions(offering.roomCode) : [],
      };
    }),
  );
  protected readonly panelEyebrow = computed(() => `${this.level()} · ${countText(this.data()?.courses.length ?? 0, 'course')}`);
  protected readonly statusText = computed(() => {
    const data = this.data();
    return data ? scheduleStatusText(data.status) : '';
  });
  protected readonly events = computed(() => scheduleEvents(this.data()?.courses ?? []));

  constructor() {
    this.start();
  }

  protected start(): void {
    this.error.set('');
    this.loading.set(true);
    const number = ++this.requestNumber;
    forkJoin({
      schedule: this.service.schedule(this.level()),
      instructors: this.service.instructorLookup(),
      rooms: this.service.rooms(),
      assistants: this.service.teachingAssistants(),
    }).subscribe({
      next: ({ schedule, instructors, rooms, assistants }) => {
        if (number !== this.requestNumber) return;
        this.instructors.set(instructors);
        this.rooms.set(rooms);
        this.assistants.set(assistants);
        this.show(schedule);
        this.loading.set(false);
      },
      error: (error: unknown) => this.failed(number, error),
    });
  }

  protected selectLevel(level: AcademicLevel): void {
    if (level === this.level() && this.data()) return;
    this.level.set(level);
    this.openCourse.set(null);
    this.info.set('');
    if (!this.instructors().length && !this.rooms().length) {
      this.start();
      return;
    }
    this.error.set('');
    this.loading.set(true);
    const number = ++this.requestNumber;
    this.service.schedule(level).subscribe({
      next: (schedule) => {
        if (number !== this.requestNumber) return;
        this.show(schedule);
        this.loading.set(false);
      },
      error: (error: unknown) => this.failed(number, error),
    });
  }

  private refresh(): void {
    const number = ++this.requestNumber;
    this.service.schedule(this.level()).subscribe({
      next: (schedule) => {
        if (number === this.requestNumber) this.data.set(schedule);
      },
      error: (error: unknown) => {
        if (number === this.requestNumber) this.notice.set(writeError(error, SCHEDULE_LOAD_ERROR));
      },
    });
  }

  private show(schedule: CollegeSchedule): void {
    this.data.set(schedule);
    if (this.firstLoad) {
      this.firstLoad = false;
      const first = schedule.courses.find((course) => course.offering)?.courseID ?? null;
      this.openCourse.set(first);
    }
  }

  private failed(number: number, error: unknown): void {
    if (number !== this.requestNumber) return;
    this.loading.set(false);
    this.data.set(null);
    this.error.set(loadError(error, SCHEDULE_LOAD_ERROR));
  }

  protected toggle(course: ScheduleCourse): void {
    const open = this.openCourse() !== course.courseID;
    this.openCourse.set(open ? course.courseID : null);
  }

  private write(request: Observable<unknown>, revert?: () => void, done?: () => void): void {
    this.info.set('');
    request.subscribe({
      next: () => {
        done?.();
        this.refresh();
      },
      error: (error: unknown) => {
        revert?.();
        this.notice.set(scheduleWriteError(withPermissionSentence(error, 'college.lectureSchedule'), SCHEDULE_ACTION_ERROR));
        this.refresh();
      },
    });
  }

  protected changeLecture(offering: ScheduleOffering, field: LectureField, event: Event): void {
    const target = event.target as HTMLSelectElement;
    const saved = { instructor: String(offering.instructorStaffID), day: offering.day, start: shortTime(offering.startTime), room: offering.roomCode }[field];
    if (target.value === saved) return;
    this.write(this.service.updateOffering(offering.offeringID, lectureUpdate(offering, field, target.value)), () => (target.value = saved));
  }

  protected changeGroup(group: ScheduleGroup, field: GroupField, event: Event): void {
    const target = event.target as HTMLSelectElement;
    const saved = { ta: String(group.taStaffID), day: group.day, start: shortTime(group.startTime), room: group.roomCode }[field];
    if (target.value === saved) return;
    this.write(this.service.updateGroup(group.groupID, groupUpdate(group, field, target.value)), () => (target.value = saved));
  }

  protected commitSeats(group: ScheduleGroup, event: Event): void {
    const input = event.target as HTMLInputElement;
    const raw = input.value.trim();
    const saved = String(group.seatCapacity);
    if (!/^\d+$/.test(raw)) {
      input.value = saved;
      return;
    }
    if (Number(raw) === group.seatCapacity) {
      input.value = saved;
      return;
    }
    this.write(this.service.updateGroup(group.groupID, groupUpdate(group, 'seats', raw)), () => (input.value = saved));
  }

  protected seatsEnter(event: Event): void {
    (event.target as HTMLInputElement).blur();
  }

  protected scheduleCourse(course: ScheduleCourse): void {
    const data = this.data();
    const instructor = eligibleInstructors(this.instructors(), course.departmentIDs)[0];
    const room = this.rooms()[0];
    if (!data || !instructor || !room) return;
    const slot = firstFreeLectureSlot(data.bookings, data.level, course.departmentIDs, instructor.staffID, room.roomCode, course.creditHours);
    this.write(
      this.service.createOffering({ courseID: course.courseID, instructorStaffID: instructor.staffID, lectureDay: slot.day, lectureStart: `${slot.start}:00`, lectureRoomCode: room.roomCode }),
      undefined,
      () => this.openCourse.set(course.courseID),
    );
  }

  protected addGroup(course: ScheduleCourse): void {
    const data = this.data();
    const offering = course.offering;
    const assistants = this.assistants();
    const rooms = this.rooms();
    if (!data || !offering || !assistants.length || !rooms.length) return;
    const ta = assistants[offering.groups.length % assistants.length];
    const lab = course.activityType === 'Lab';
    const room = rooms.find((item) => item.type.toLowerCase().includes('lab') === lab) ?? rooms[0];
    const slot = firstFreeGroupSlot(data.bookings, data.level, course.departmentIDs, ta.staffID, room.roomCode);
    this.write(this.service.createGroup({ offeringID: offering.offeringID, taStaffID: ta.staffID, day: slot.day, startTime: `${slot.start}:00`, roomCode: room.roomCode, seatCapacity: 25 }));
  }

  protected readonly removing = signal<{ group: ScheduleGroup; text: { title: string; body: string } } | null>(null);

  protected askRemoveGroup(courseCode: string, group: ScheduleGroup): void {
    this.removing.set({ group, text: removeGroupText(courseCode, group) });
  }

  protected removeGroup(group: ScheduleGroup): void {
    this.removing.set(null);
    this.write(this.service.deleteGroup(group.groupID));
  }

  protected saveDraft(): void {
    this.info.set(ALL_CHANGES_SAVED);
  }

  protected publish(): void {
    const level = this.level();
    this.confirmPublish.set(false);
    this.service.publishSchedule(level).subscribe({
      next: () => {
        this.info.set(`${level} schedule published. Students see it in Course Registration and instructors in their schedules.`);
        this.refresh();
      },
      error: (error: unknown) => this.notice.set(scheduleWriteError(withPermissionSentence(error, 'college.lectureSchedule'), SCHEDULE_ACTION_ERROR)),
    });
  }

  protected publishBody(): string {
    return PUBLISH_BODY(this.level());
  }

  protected endOf(start: string, hours: number): string {
    return plusHours(shortTime(start), hours);
  }

  private instructorOptions(course: ScheduleCourse, offering: ScheduleOffering): { staffID: number; nameEn: string }[] {
    const list = eligibleInstructors(this.instructors(), course.departmentIDs).map(({ staffID, nameEn }) => ({ staffID, nameEn }));
    return list.some((item) => item.staffID === offering.instructorStaffID) ? list : [{ staffID: offering.instructorStaffID, nameEn: offering.instructorName }, ...list];
  }

  protected taOptions(group: ScheduleGroup): { staffID: number; nameEn: string }[] {
    const list = this.assistants().map(({ staffID, nameEn }) => ({ staffID, nameEn }));
    return list.some((item) => item.staffID === group.taStaffID) ? list : [{ staffID: group.taStaffID, nameEn: group.taName }, ...list];
  }

  protected roomOptions(current: string): string[] {
    return this.withCurrent(this.rooms().map((room) => room.roomCode), current);
  }

  private withCurrent(list: string[], current: string): string[] {
    return list.includes(current) ? list : [current, ...list];
  }
}

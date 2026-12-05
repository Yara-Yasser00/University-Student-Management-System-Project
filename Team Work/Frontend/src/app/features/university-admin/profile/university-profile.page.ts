import { NgTemplateOutlet } from '@angular/common';
import { Component, computed } from '@angular/core';
import { LucideAlertTriangle, LucideLockKeyhole, LucideSave } from '@lucide/angular';
import { UniversityAdminProfile } from '../../../models';
import { initials } from '../../../layout/display-name';
import { PageHeading, PageHeadingAction } from '../../../shared/page-heading/page-heading';
import { ProfileSummary } from '../../../shared/profile-summary/profile-summary';
import { profileDate } from '../../instructor/instructor-format';
import { CollegeProfilePage } from '../../college-admin/profile/college-profile.page';

@Component({
  selector: 'app-university-profile-page',
  imports: [NgTemplateOutlet, PageHeading, PageHeadingAction, ProfileSummary, LucideSave, LucideLockKeyhole, LucideAlertTriangle],
  templateUrl: '../../college-admin/profile/college-profile.page.html',
  styles: ':host { display: contents; }',
})
export class UniversityProfilePage extends CollegeProfilePage {
  protected override readonly view = computed(() => {
    const profile = this.profile() as unknown as UniversityAdminProfile | null;
    if (!profile) return null;
    return {
      initials: initials(profile.nameEn),
      note: 'University System Administrator · All colleges',
      cover: '/img/main-building.jpg',
      personal: [
        ['Arabic Name', profile.nameAr],
        ['English Name', profile.nameEn],
        ['Admin ID', profile.loginID],
        ['Gender', profile.gender],
        ['Nationality', profile.nationality],
        ['National ID', profile.nationalIDMasked],
      ],
      administrative: [
        ['Scope', 'All colleges'],
        ['Position', 'University System Administrator'],
        ['Appointed', profile.createdAt ? profileDate(profile.createdAt) : null],
        ['Status', profile.status],
      ],
    } as const;
  }) as unknown as CollegeProfilePage['view'];
}

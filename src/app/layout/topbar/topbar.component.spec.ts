import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { of } from 'rxjs';

import { TopbarComponent } from './topbar.component';
import { AuthService } from '../../core/services/auth.service';
import { SessionStore } from '../../core/services/session.store';
import { GitlabStatus, MeResponse, User } from '../../core/api/api.types';

describe('TopbarComponent', () => {
  let session: SessionStore;
  let auth: { logout: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    auth = { logout: vi.fn().mockReturnValue(of(void 0)) };
    TestBed.configureTestingModule({
      imports: [TopbarComponent],
      providers: [provideRouter([]), { provide: AuthService, useValue: auth }],
    });
    session = TestBed.inject(SessionStore);
  });

  function render(user: User | null, gitlab: GitlabStatus | null): HTMLElement {
    session.set({ user, gitlab } as MeResponse);
    const fixture = TestBed.createComponent(TopbarComponent);
    fixture.detectChanges();
    return fixture.nativeElement as HTMLElement;
  }

  it('shows the user full name', () => {
    const el = render({ full_name: 'Ada Lovelace', email: 'ada@x.io' } as User, null);
    expect(el.textContent).toContain('Ada Lovelace');
  });

  it('shows Connect GitLab link when nothing is connected', () => {
    const el = render({ username: 'ada' } as User, { has_oauth: false, has_pat: false });
    const a = Array.from(el.querySelectorAll('a')).find((x) => x.textContent?.includes('Connect GitLab'));
    expect(a).toBeTruthy();
    expect(a!.getAttribute('href')).toBe('/settings?tab=gitlab');
  });

  it('shows read-only state with hint title', () => {
    const el = render({ username: 'ada' } as User, { has_oauth: true, has_pat: false });
    const node = el.querySelector('[title="Add a personal access token with the api scope to edit runners"]');
    expect(node?.textContent).toContain('GitLab read-only');
  });

  it('shows connected state with a PAT', () => {
    const el = render({ username: 'ada' } as User, { has_pat: true });
    expect(el.textContent).toContain('GitLab connected');
  });

  it('logs out then navigates to login', async () => {
    const el = render({ username: 'ada' } as User, null);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const btn = Array.from(el.querySelectorAll('button')).find((b) => b.textContent?.includes('Log out'))!;
    btn.click();
    expect(auth.logout).toHaveBeenCalled();
    expect(navigate).toHaveBeenCalledWith('/auth/login');
  });
});

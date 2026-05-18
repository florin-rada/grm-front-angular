import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { delay } from 'rxjs/operators';
import { Team } from '../models/team.model';

@Injectable({ providedIn: 'root' })
export class TeamsService {
  private readonly MOCK_TEAMS: Team[] = [
    { id: 'team-a', name: 'Platform', members: ['alice', 'bob', 'charlie'], runnerCount: 8, costMtd: 4210.5 },
    { id: 'team-b', name: 'Frontend', members: ['diana', 'evan'], runnerCount: 5, costMtd: 2780.0 },
    { id: 'team-c', name: 'Backend', members: ['fiona', 'george', 'harry', 'iris'], runnerCount: 12, costMtd: 6340.25 },
    { id: 'team-d', name: 'Data', members: ['julia', 'kevin'], runnerCount: 6, costMtd: 3150.75 },
    { id: 'team-e', name: 'Security', members: ['liam', 'mia', 'noah'], runnerCount: 4, costMtd: 1940.0 },
  ];

  getTeams(): Observable<Team[]> {
    return of(this.MOCK_TEAMS).pipe(delay(400));
  }

  getTeamById(id: string): Observable<Team> {
    return of(this.MOCK_TEAMS.find((t) => t.id === id)!).pipe(delay(200));
  }

  getTeamNames(): Observable<string[]> {
    return of(this.MOCK_TEAMS.map((t) => t.name)).pipe(delay(100));
  }
}

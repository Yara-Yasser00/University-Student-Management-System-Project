import { LOGIN_MESSAGES, checkLogin, roleFromId } from './login-id';

describe('roleFromId', () => {
  it.each([
    ['student', 'ST-2021-0842', 'Student'],
    ['instructor', 'INS-0048', 'Instructor'],
    ['admin', 'ADM-UNI-001', 'UniversityAdmin'],
    ['admin', 'ADM-FCAI-012', 'CollegeAdmin'],
    ['admin', 'ADM-TH-002', 'CollegeAdmin'],
    ['admin', 'ADM-EDU2-004', 'CollegeAdmin'],
  ] as const)('accepts %s ID %s as %s', (portal, id, role) => {
    expect(roleFromId(portal, id)).toEqual({ role });
  });

  it.each([
    ['student', 'INS-0048', LOGIN_MESSAGES.student],
    ['student', 'ADM-UNI-001', LOGIN_MESSAGES.student],
    ['instructor', 'ST-2021-0842', LOGIN_MESSAGES.instructor],
    ['instructor', 'ADM-FCAI-012', LOGIN_MESSAGES.instructor],
    ['admin', 'ST-2021-0842', LOGIN_MESSAGES.admin],
    ['admin', 'INS-0048', LOGIN_MESSAGES.admin],
    ['admin', 'ADM-001', LOGIN_MESSAGES.admin],
    ['admin', 'ADM--001', LOGIN_MESSAGES.admin],
    ['admin', 'ADMIN', LOGIN_MESSAGES.admin],
  ] as const)('rejects %s ID %s with the prototype message', (portal, id, error) => {
    expect(roleFromId(portal, id)).toEqual({ error });
  });

  it('trims and ignores case', () => {
    expect(roleFromId('student', '  st-2021-0842  ')).toEqual({ role: 'Student' });
    expect(roleFromId('instructor', 'ins-0048')).toEqual({ role: 'Instructor' });
    expect(roleFromId('admin', ' adm-uni-001 ')).toEqual({ role: 'UniversityAdmin' });
    expect(roleFromId('admin', 'adm-sci-003')).toEqual({ role: 'CollegeAdmin' });
  });

  it('asks for the ID when it is empty or blank', () => {
    expect(roleFromId('student', '')).toEqual({ error: LOGIN_MESSAGES.idRequired });
    expect(roleFromId('admin', '   ')).toEqual({ error: LOGIN_MESSAGES.idRequired });
  });

  it('uses the prototype texts and never the FCAI-only demo message', () => {
    expect(LOGIN_MESSAGES.passwordRequired).toBe('Enter your password.');
    expect(LOGIN_MESSAGES.idRequired).toBe('Enter your University ID.');
    expect(LOGIN_MESSAGES.student).toBe('Student IDs start with ST-, for example ST-2021-0842.');
    expect(LOGIN_MESSAGES.instructor).toBe('Instructor IDs start with INS-, for example INS-0048.');
    expect(LOGIN_MESSAGES.admin).toBe('Admin IDs start with ADM-UNI- (University Admin) or ADM-<college>- (College Admin).');
    expect(Object.values(LOGIN_MESSAGES).join(' ')).not.toContain('Only the Faculty');
  });
});

describe('checkLogin', () => {
  it('checks the password before the ID', () => {
    expect(checkLogin('student', '', '')).toEqual({ error: LOGIN_MESSAGES.passwordRequired });
    expect(checkLogin('instructor', 'ST-1', '  ')).toEqual({ error: LOGIN_MESSAGES.passwordRequired });
  });

  it('then checks the ID', () => {
    expect(checkLogin('student', '', 'secret')).toEqual({ error: LOGIN_MESSAGES.idRequired });
    expect(checkLogin('instructor', 'ST-1', 'secret')).toEqual({ error: LOGIN_MESSAGES.instructor });
    expect(checkLogin('admin', 'ADM-FCAI-012', 'secret')).toEqual({ role: 'CollegeAdmin' });
  });
});

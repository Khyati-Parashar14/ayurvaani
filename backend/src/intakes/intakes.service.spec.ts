import { ForbiddenException } from '@nestjs/common';
import { IntakesService } from './intakes.service';

describe('IntakesService', () => {
  it('creates an intake and returns the generated token_code', async () => {
    const singleMock = jest.fn().mockResolvedValue({
      data: {
        id: 'enc-1',
        patient_id: 'pat-1',
        token_code: 'AV-20261223-0001',
        status: 'submitted',
      },
      error: null,
    });
    const selectMock = jest.fn().mockReturnValue({ single: singleMock });
    const insertMock = jest.fn().mockReturnValue({ select: selectMock });
    const fromMock = jest.fn().mockReturnValue({ insert: insertMock });

    const service = new IntakesService({
      adminClient: { from: fromMock },
    } as any);

    const created = await service.createIntake('pat-1', {
      chief_complaint: 'Persistent headache',
      symptoms_text: 'Throbbing pain for 2 days',
      input_method: 'voice',
      input_language: 'en-IN',
    });

    expect(created.token_code).toBe('AV-20261223-0001');
    expect(insertMock).toHaveBeenCalledWith(
      expect.objectContaining({
        patient_id: 'pat-1',
        chief_complaint: 'Persistent headache',
        input_method: 'voice',
      }),
    );
  });

  it('blocks a patient from reading another patient encounter', async () => {
    const singleMock = jest.fn().mockResolvedValue({
      data: { id: 'enc-2', patient_id: 'other-patient' },
      error: null,
    });
    const eqMock = jest.fn().mockReturnValue({ single: singleMock });
    const selectMock = jest.fn().mockReturnValue({ eq: eqMock });
    const fromMock = jest.fn().mockReturnValue({ select: selectMock });

    const service = new IntakesService({
      adminClient: { from: fromMock },
    } as any);

    await expect(
      service.getAuthorizedEncounter('enc-2', {
        id: 'pat-1',
        email: 'p@test.com',
        role: 'patient',
        approval_status: 'approved',
        full_name: 'Patient One',
        accessToken: 'tok',
      }),
    ).rejects.toThrow(ForbiddenException);
  });
});

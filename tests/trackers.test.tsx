import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/preact';
import { App } from '../src/app';
import { addActivity, getAllActivities } from '../src/data/activities';
import { getAllWeights, saveWeight } from '../src/data/weights';
import { getFeatures, setFeatures } from '../src/data/settings';
import { toDateInputValue } from '../src/utils/dates';

const today = () => toDateInputValue(Date.now());

/** Opens the app with both trackers switched on. */
async function renderWithTrackers() {
  await setFeatures({ activity: true, weight: true });
  render(<App />);
  await screen.findByText('הוספת פעילות');
}

describe('optional trackers (CR-003)', () => {
  it('are hidden by default and switched on in Settings', async () => {
    render(<App />);
    await screen.findByText('עדיין לא נרשם דבר ביום הזה.');
    expect(screen.queryByText('הוספת פעילות')).toBeNull();
    expect(screen.queryByText('הוספת משקל')).toBeNull();

    fireEvent.click(screen.getByLabelText('הגדרות'));
    const activitySwitch = (await screen.findByRole('switch', {
      name: 'פעילות גופנית',
    })) as HTMLInputElement;
    expect(activitySwitch.checked).toBe(false);
    fireEvent.click(activitySwitch);
    fireEvent.click(screen.getByRole('switch', { name: 'משקל' }));
    await waitFor(async () =>
      expect(await getFeatures()).toEqual({ activity: true, weight: true }),
    );

    fireEvent.click(screen.getByLabelText('חזרה ליומן'));
    expect(await screen.findByText('הוספת פעילות')).toBeTruthy();
    expect(screen.getByText('הוספת משקל')).toBeTruthy();
  });

  it('adds an activity with free text, duration and distance', async () => {
    await renderWithTrackers();
    fireEvent.click(screen.getByText('הוספת פעילות'));
    const dialog = await screen.findByRole('dialog');
    fireEvent.input(within(dialog).getByLabelText('מה עשית?'), {
      target: { value: 'רכיבה לים' },
    });
    fireEvent.input(within(dialog).getByLabelText('משך (דקות)'), { target: { value: '75' } });
    fireEvent.input(within(dialog).getByLabelText('מרחק (ק״מ)'), { target: { value: '22,5' } });
    fireEvent.click(within(dialog).getByText('שמירה'));

    expect(await screen.findByText('רכיבה לים')).toBeTruthy();
    expect(screen.getByText('1 שע׳ 15 דק׳ · 22.5 ק״מ')).toBeTruthy();
    // A day with only an activity is not "empty".
    expect(screen.queryByText('עדיין לא נרשם דבר ביום הזה.')).toBeNull();
    const [stored] = await getAllActivities();
    expect(stored).toMatchObject({ text: 'רכיבה לים', durationMin: 75, distanceKm: 22.5 });
  });

  it('shows a gentle error for an empty activity or a bad distance', async () => {
    await renderWithTrackers();
    fireEvent.click(screen.getByText('הוספת פעילות'));
    const dialog = await screen.findByRole('dialog');
    fireEvent.click(within(dialog).getByText('שמירה'));
    expect((await within(dialog).findByRole('alert')).textContent).toBe('צריך לתאר את הפעילות.');
    fireEvent.input(within(dialog).getByLabelText('מה עשית?'), { target: { value: 'Run' } });
    fireEvent.input(within(dialog).getByLabelText('מרחק (ק״מ)'), { target: { value: 'far' } });
    fireEvent.click(within(dialog).getByText('שמירה'));
    await waitFor(() =>
      expect(within(dialog).getByRole('alert').textContent).toBe(
        'המרחק צריך להיות מספר גדול מ-0, עד 1000 ק״מ.',
      ),
    );
    expect(await getAllActivities()).toHaveLength(0);
  });

  it('edits and deletes an activity', async () => {
    await addActivity({ text: 'Yoga', doneAt: Date.now(), durationMin: 30 });
    await renderWithTrackers();
    fireEvent.click(await screen.findByText('Yoga'));
    const dialog = await screen.findByRole('dialog');
    expect(within(dialog).getByText('עריכת פעילות')).toBeTruthy();
    fireEvent.click(within(dialog).getByText('מחיקה'));
    fireEvent.click(
      within(await screen.findByRole('dialog', { name: 'למחוק את הפעילות?' })).getByText('מחיקה'),
    );
    await waitFor(() => expect(screen.queryByText('Yoga')).toBeNull());
    expect(await getAllActivities()).toHaveLength(0);
  });

  it("records today's weight, then edits it", async () => {
    await renderWithTrackers();
    fireEvent.click(screen.getByText('הוספת משקל'));
    let dialog = await screen.findByRole('dialog');
    fireEvent.input(within(dialog).getByLabelText('משקל (ק״ג)'), { target: { value: '62,4' } });
    fireEvent.click(within(dialog).getByText('שמירה'));
    fireEvent.click(await screen.findByText('62.4 ק״ג'));

    dialog = await screen.findByRole('dialog');
    const input = within(dialog).getByLabelText('משקל (ק״ג)') as HTMLInputElement;
    expect(input.value).toBe('62.4');
    fireEvent.input(input, { target: { value: '62.9' } });
    fireEvent.click(within(dialog).getByText('שמירה'));
    expect(await screen.findByText('62.9 ק״ג')).toBeTruthy();
    expect(await getAllWeights()).toEqual([expect.objectContaining({ date: today(), kg: 62.9 })]);
  });

  it('shows the weight graph and list, neutrally', async () => {
    const d = (offset: number) => toDateInputValue(Date.now() - offset * 86_400_000);
    await saveWeight({ date: d(20), kg: 61 });
    await saveWeight({ date: d(10), kg: 61.5, note: 'אחרי חופשה' });
    await saveWeight({ date: d(0), kg: 61.2 });
    await saveWeight({ date: d(200), kg: 59 });
    await renderWithTrackers();
    fireEvent.click(screen.getByText('גרף משקל'));

    const chart = await screen.findByRole('img', { name: /^גרף משקל: 3 רישומים/ });
    expect(chart.querySelectorAll('circle')).toHaveLength(3);
    expect(chart.querySelector('path')).toBeTruthy();
    expect(screen.getByText('אחרי חופשה')).toBeTruthy();
    expect(screen.getByRole('button', { name: '3 חודשים' }).getAttribute('aria-pressed')).toBe(
      'true',
    );

    fireEvent.click(screen.getByRole('button', { name: 'הכול' }));
    await waitFor(() =>
      expect(screen.getByRole('img', { name: /^גרף משקל: 4 רישומים/ })).toBeTruthy(),
    );
    expect(screen.getByText('59.0 ק״ג')).toBeTruthy();
  });

  it('finds activities in search', async () => {
    await addActivity({ text: 'Swimming in the sea', doneAt: Date.now() });
    await renderWithTrackers();
    fireEvent.click(screen.getByLabelText('חיפוש'));
    fireEvent.input(screen.getByPlaceholderText('חיפוש ביומן'), { target: { value: 'swim' } });
    expect(await screen.findByText('Swimming in the sea')).toBeTruthy();
    expect(screen.getByText('נמצאה רשומה אחת')).toBeTruthy();
  });
});

describe('PDF export with trackers', () => {
  it('includes the weight and activities of each day when switched on', async () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    await addActivity({ text: 'Bike ride', doneAt: Date.now(), distanceKm: 12 });
    await saveWeight({ date: today(), kg: 70 });
    await renderWithTrackers();
    fireEvent.click(screen.getByLabelText('הגדרות'));
    await waitFor(() => {
      const root = document.querySelector('.print-root');
      expect(root?.textContent).toContain('Bike ride');
    });
    fireEvent.click(screen.getByText('יצירת PDF'));
    await waitFor(() => expect(print).toHaveBeenCalledTimes(1));
    const root = document.querySelector('.print-root')!;
    expect(root.textContent).toContain('משקל: 70.0 ק״ג');
    expect(root.textContent).toContain('12 ק״מ');
    expect(root.textContent).toContain('2 רשומות');
    window.dispatchEvent(new Event('afterprint'));
    print.mockRestore();
    document.querySelectorAll('.print-root').forEach((el) => el.remove());
  });
});

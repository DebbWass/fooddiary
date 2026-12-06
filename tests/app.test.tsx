import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/preact';
import { App } from '../src/app';
import { getAllEntries } from '../src/data/entries';

describe('App', () => {
  it('starts in Hebrew, RTL, with the quick-add box', async () => {
    render(<App />);
    expect(document.documentElement.dir).toBe('rtl');
    expect(document.documentElement.lang).toBe('he');
    expect(screen.getByLabelText('מה אכלת?')).toBeTruthy();
    expect(await screen.findByText('עדיין לא נרשם דבר ביום הזה.')).toBeTruthy();
  });

  it("quick add: Enter saves the entry and shows it in today's list", async () => {
    render(<App />);
    const box = screen.getByLabelText('מה אכלת?') as HTMLTextAreaElement;
    fireEvent.input(box, { target: { value: 'יוגורט עם granola' } });
    fireEvent.keyDown(box, { key: 'Enter' });
    expect(await screen.findByText('יוגורט עם granola')).toBeTruthy();
    expect(box.value).toBe('');
    const all = await getAllEntries();
    expect(all).toHaveLength(1);
    expect(all[0]!.text).toBe('יוגורט עם granola');
  });

  it('quick add: empty text shows a gentle error and saves nothing', async () => {
    render(<App />);
    fireEvent.click(screen.getByLabelText('שמירת רשומה'));
    expect(await screen.findByRole('alert')).toHaveProperty('textContent', 'צריך לכתוב מה אכלת.');
    expect(await getAllEntries()).toHaveLength(0);
  });

  it('navigates to calendar, search and settings and back', async () => {
    render(<App />);
    fireEvent.click(screen.getByLabelText('לוח שנה'));
    expect(await screen.findByText('הצגת היום ביומן')).toBeTruthy();
    fireEvent.click(screen.getByLabelText('חיפוש'));
    expect(await screen.findByText('אפשר להקליד מילה כדי לחפש ברשומות.')).toBeTruthy();
    fireEvent.click(screen.getByLabelText('הגדרות'));
    expect(await screen.findByText('גיבוי ונתונים')).toBeTruthy();
    fireEvent.click(screen.getByLabelText('חזרה ליומן'));
    expect(screen.getByLabelText('מה אכלת?')).toBeTruthy();
  });

  it('switching to English changes text and direction', async () => {
    render(<App />);
    fireEvent.click(screen.getByLabelText('הגדרות'));
    fireEvent.click(await screen.findByText('English'));
    await waitFor(() => expect(document.documentElement.dir).toBe('ltr'));
    expect(document.documentElement.lang).toBe('en');
    expect(screen.getByText('Backup & data')).toBeTruthy();
  });
});

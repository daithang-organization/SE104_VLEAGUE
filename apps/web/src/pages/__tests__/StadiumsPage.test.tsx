import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { message } from 'antd';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/* ---------- hoisted mocks ---------- */
const mockStadiumApi = vi.hoisted(() => ({
  apiGetStadiums: vi.fn().mockResolvedValue([
    {
      id: 's1',
      name: 'Sân Mỹ Đình',
      city: 'Hà Nội',
      address: 'Mỹ Đình, Nam Từ Liêm',
      capacity: 40000,
      country: 'Việt Nam',
      fifaStars: null,
    },
    {
      id: 's2',
      name: 'Sân Thống Nhất',
      city: 'TP.HCM',
      address: 'Q.10',
      capacity: 25000,
      country: 'Việt Nam',
      fifaStars: 2,
    },
  ]),
  apiCreateStadium: vi.fn(),
  apiUpdateStadium: vi.fn(),
  apiDeleteStadium: vi.fn(),
}));

const mockTeamApi = vi.hoisted(() => ({
  apiGetTeams: vi.fn().mockResolvedValue({
    data: [
      {
        id: 't1',
        name: 'TP.HCM FC',
        city: 'TP.HCM',
        status: 'ACTIVE',
        stadiumId: 's2',
      },
      {
        id: 't2',
        name: 'Hà Nội FC',
        city: 'Hà Nội',
        status: 'ACTIVE',
        stadiumId: null,
      },
    ],
  }),
}));

const mockAuth = vi.hoisted(() => ({
  useAuth: vi.fn().mockReturnValue({ user: { role: 'ADMIN' } }),
}));

const mockTeamManagerApi = vi.hoisted(() => ({
  apiCreateManagerStadiumRequest: vi.fn(),
  apiDeleteManagerStadiumRequest: vi.fn(),
  apiGetManagerStadiumRequests: vi.fn().mockResolvedValue([]),
  apiGetMyManagerStadiumRequests: vi.fn().mockResolvedValue([]),
  apiGetTeamManagerManagedTeam: vi.fn().mockResolvedValue({
    id: 't1',
    name: 'TP.HCM FC',
    shortName: 'HCM',
    status: 'ACTIVE',
    stadiumId: 's2',
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-01-01T00:00:00Z',
  }),
  apiReviewManagerStadiumRequest: vi.fn(),
  apiUpdateManagerStadiumRequest: vi.fn(),
}));

vi.mock('../../services/stadiumApi', () => mockStadiumApi);
vi.mock('../../services/teamApi', () => mockTeamApi);
vi.mock('../../services/teamManagerApi', () => mockTeamManagerApi);
vi.mock('../../auth/AuthContext', () => mockAuth);
vi.mock('react-router-dom', () => ({
  useLocation: () => ({ state: null }),
  useNavigate: () => vi.fn(),
}));
const mockTranslate = (key: string) => key;
vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: mockTranslate }),
}));
vi.mock('../../components', () => ({
  AppMenuIcon: ({ menuKey }: { menuKey: string }) => (
    <span data-testid={`app-menu-icon-${menuKey}`} />
  ),
  TableSkeleton: () => <div>Loading...</div>,
}));

import StadiumsPage from '../StadiumsPage';

function renderPage() {
  return render(<StadiumsPage />);
}

describe('StadiumsPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockAuth.useAuth.mockReturnValue({ user: { role: 'ADMIN' } });
  });

  afterEach(async () => {
    message.destroy();
    cleanup();
    await new Promise((resolve) => setTimeout(resolve, 0));
  });

  it('renders title', async () => {
    const { container } = renderPage();
    await waitFor(() => {
      expect(screen.getByText('stadiums.title')).toBeInTheDocument();
      expect(container.querySelector('.page-hero')).toBeInTheDocument();
    });
  });

  it('summarizes stadium inventory in the hero metrics', async () => {
    renderPage();

    await waitFor(() => {
      expect(
        screen.getByText('stadiums.maxCapacity').closest('.page-hero-metric'),
      ).toHaveTextContent('40.000');
      expect(
        screen.getByText('stadiums.maxCapacity').closest('.page-hero-metric'),
      ).toHaveTextContent('Sân Mỹ Đình');
      expect(
        screen.getByText('stadiums.minCapacity').closest('.page-hero-metric'),
      ).toHaveTextContent('25.000');
      expect(
        screen.getByText('stadiums.minCapacity').closest('.page-hero-metric'),
      ).toHaveTextContent('Sân Thống Nhất');
    });
  });

  it('fetches stadiums on mount', async () => {
    renderPage();
    await waitFor(() => {
      expect(mockStadiumApi.apiGetStadiums).toHaveBeenCalled();
    });
  });

  it('displays stadium data', async () => {
    renderPage();
    await waitFor(() => {
      expect(mockStadiumApi.apiGetStadiums).toHaveBeenCalledTimes(1);
    });
  });

  it('shows add button for admin', async () => {
    renderPage();
    await waitFor(() => {
      expect(screen.getByText('stadiums.addBtn')).toBeInTheDocument();
    });
  });

  it('hides add button for non-admin', async () => {
    mockAuth.useAuth.mockReturnValue({ user: { role: 'PUBLIC' } });
    renderPage();
    await waitFor(() => {
      expect(mockStadiumApi.apiGetStadiums).toHaveBeenCalledTimes(1);
    });
    expect(screen.queryByText('stadiums.addBtn')).not.toBeInTheDocument();
  });

  it('renders manager stadium tabs and home stadium action', async () => {
    mockAuth.useAuth.mockReturnValue({ user: { role: 'TEAM_MANAGER' } });
    renderPage();

    await waitFor(() => {
      expect(screen.getByText('Danh sách sân vận động')).toBeInTheDocument();
      expect(screen.getByText('Sân vận động của tôi')).toBeInTheDocument();
      expect(screen.getByText('Chỉnh sửa sân nhà')).toBeInTheDocument();
    });
    expect(mockTeamManagerApi.apiGetTeamManagerManagedTeam).toHaveBeenCalled();
    expect(mockTeamManagerApi.apiGetMyManagerStadiumRequests).toHaveBeenCalled();
  });

  it('lets admin update stadium country and FIFA stars', async () => {
    mockStadiumApi.apiUpdateStadium.mockResolvedValue({
      id: 's1',
      name: 'Sân Mỹ Đình',
      city: 'Hà Nội',
      country: 'Việt Nam',
      fifaStars: 2,
    });
    renderPage();

    await waitFor(() => {
      expect(screen.getAllByText('Sân Mỹ Đình').length).toBeGreaterThan(0);
    });

    const editButton = screen
      .getAllByRole('button', { name: 'stadiums.editAction' })
      .find((button) => !button.hasAttribute('disabled'));
    if (!editButton) throw new Error('Expected an enabled stadium edit button');
    fireEvent.click(editButton);

    const countryInput = await screen.findByLabelText('stadiums.formCountry');
    const fifaStarsInput = screen.getByLabelText('stadiums.formFifaStars');

    await userEvent.clear(countryInput);
    await userEvent.type(countryInput, 'Việt Nam');
    await userEvent.clear(fifaStarsInput);
    await userEvent.type(fifaStarsInput, '2');
    await userEvent.click(screen.getByText('common.save'));

    await waitFor(() => {
      expect(mockStadiumApi.apiUpdateStadium).toHaveBeenCalledWith(
        's1',
        expect.objectContaining({
          country: 'Việt Nam',
          fifaStars: 2,
        }),
      );
      expect(mockStadiumApi.apiGetStadiums).toHaveBeenCalledTimes(2);
    });
  });
});

# Frontend - JEB Incubator

## 📋 Description

The JEB Incubator user interface is developed with **Next.js 15** and **React 19**. It offers a modern and responsive interface to interact with the incubation ecosystem, allowing startups, investors, and partners to connect and collaborate.

## 🏗️ Architecture

### File Structure

```
frontend/
├── app/                    # Next.js 15 App Router
│   ├── globals.css        # Global styles with Tailwind CSS
│   ├── layout.tsx         # Main application layout
│   ├── page.tsx          # Homepage
│   ├── admin/            # Administration interface
│   ├── events/           # Events management
│   ├── investor/         # Investor dashboard
│   ├── login/            # Login page
│   ├── profile/          # User profile
│   ├── public/           # Public pages
│   ├── register/         # Registration
│   ├── reset-password/   # Password reset
│   └── startup/          # Startup dashboard
├── components/            # Reusable components
│   ├── ui/               # Base UI components (shadcn/ui)
│   ├── ProtectedRoute.tsx # Route protection
│   ├── StartupViewAnalytics.tsx # Startup analytics
│   └── export-dropdown.tsx # Data export
├── contexts/             # React contexts
│   └── AuthContext.tsx   # Authentication management
├── hooks/                # Custom hooks
│   └── use-mobile.ts     # Mobile detection
├── lib/                  # Utilities and configuration
├── public/               # Static assets
├── services/             # API services
├── components.json       # shadcn/ui configuration
├── next.config.ts        # Next.js configuration
├── tailwind.config.js    # Tailwind CSS configuration
├── package.json          # Dependencies and scripts
└── tsconfig.json         # TypeScript configuration
```

### Technologies Used

- **Next.js 15**: React framework with App Router
- **React 19**: UI library with latest features
- **TypeScript**: Static typing for better maintainability
- **Tailwind CSS 4**: Utility CSS framework
- **shadcn/ui**: Accessible and customizable UI components
- **Framer Motion**: Smooth animations
- **React Hook Form**: Form management
- **Zod**: Schema validation
- **Recharts**: Charts and visualizations
- **Lucide React**: Modern icons

## 🚀 Installation and Setup

### Prerequisites

- Node.js 18+
- pnpm (recommended package manager)
- Backend API running on port 9000

### Local Installation

1. **Navigate to the frontend folder**
```bash
cd frontend
```

2. **Install dependencies**
```bash
pnpm install
# or
npm install
# or
yarn install
```

3. **Start the development server**
```bash
pnpm dev
# or
npm run dev
# or
yarn dev
```

The application will be available at `http://localhost:4000`

### Setup with Docker (recommended)

```bash
# From the project root
make run
# or
docker-compose up
```

### Available Scripts

```json
{
  "dev": "next dev --turbopack -p 4000",     // Development with Turbopack
  "build": "next build --turbopack",         // Production build
  "start": "next start -p 4000",             // Production start
  "lint": "eslint"                           // ESLint linting
}
```

## 🎨 User Interface

### Main Pages

#### 🏠 Homepage (`/`)
- Platform presentation
- Recent news
- Upcoming events
- Featured startups

#### 👤 Authentication
- **Login** (`/login`): Authentication with email/password
- **Registration** (`/register`): Account creation with role selection
- **Reset** (`/reset-password`): Password recovery

#### 🚀 Startup Dashboard (`/startup`)
- Startup profile overview
- Visibility analytics
- Founder management
- Conversations with investors
- Available opportunities

#### 💼 Investor Dashboard (`/investor`)
- Investment portfolio
- Startup search
- Active conversations
- Investment opportunities

#### 📅 Events (`/events`)
- List of upcoming events
- Event details and registration
- Participation history

#### 👥 Public Pages (`/public`)
- Startup directory
- Public profiles
- News and resources

#### ⚙️ Administration (`/admin`)
- User management
- Content moderation
- Global statistics
- Platform configuration

### UI Components

#### Base Components (shadcn/ui)
- **Button**: Buttons with variants
- **Input**: Input fields
- **Dialog**: Modals and popups
- **Select**: Dropdown selectors
- **Avatar**: Profile photos
- **Navigation Menu**: Navigation menus
- **Alert Dialog**: Confirmations
- **Tooltip**: Tooltips

#### Business Components
- **ProtectedRoute**: Role-based access protection
- **StartupViewAnalytics**: Analytics for startups
- **StartupViewStats**: Detailed statistics
- **ExportDropdown**: Data export to PDF/Excel

## 🔐 Authentication Management

### AuthContext

The authentication context manages:
- User login state
- Secure JWT token storage
- Automatic redirection
- Token refresh

```typescript
const { user, login, logout, isLoading } = useAuth();
```

### Route Protection

```typescript
<ProtectedRoute allowedRoles={['startup', 'founder']}>
  <StartupDashboard />
</ProtectedRoute>
```

## 📱 Responsiveness

### Tailwind Breakpoints

- **Mobile**: `< 640px`
- **Tablet**: `640px - 1024px`
- **Desktop**: `> 1024px`

### Mobile Hook

```typescript
const isMobile = useMobile(); // true if width < 768px
```

## 🎯 Main Features

### 🏢 Startup Management
- Profile creation and editing
- Logo and image upload
- Founder management
- Visibility metrics tracking

### 💰 Investment System
- Startup search and filtering
- Guided investment process
- Portfolio tracking
- Performance analytics

### 💬 Chat System
- Real-time conversations
- Intuitive interface
- New message notifications
- Complete history

### 📊 Analytics and Reporting
- Custom dashboards
- Interactive charts (Recharts)
- Data export
- Performance metrics

### 🎪 Event Management
- Event calendar
- Online registration
- Participant management
- Notifications and reminders

## 🎨 Styling and Design

### Tailwind CSS 4

Custom configuration with:
- JEB color palette
- Reusable components
- Custom animations
- Responsive design

### Dark/Light Theme

Native dark mode support with user preferences.

### Animations

Using Framer Motion for:
- Page transitions
- Component animations
- Micro-interactions
- Loading states

## 🔧 Configuration

### Next.js Config

```typescript
// next.config.ts
const nextConfig = {
  experimental: {
    turbo: true, // Turbopack for development
  },
  images: {
    domains: ['localhost'], // Allowed domains for images
  },
};
```

### Tailwind Config

```javascript
// tailwind.config.js
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        // Custom JEB colors
      },
    },
  },
  plugins: [],
};
```

## 📡 API Services

### Service Structure

```typescript
// services/api.ts
class ApiService {
  async getStartups(): Promise<Startup[]>
  async createStartup(data: StartupData): Promise<Startup>
  async updateStartup(id: string, data: StartupData): Promise<Startup>
  // ...
}
```

### Error Handling

- Request/response interceptors
- Centralized error management
- Automatic retry
- User feedback

## 🧪 Tests

### Test Structure

```bash
# Unit tests
npm run test

# Integration tests
npm run test:integration

# E2E tests
npm run test:e2e
```

### Testing Tools

- **Jest**: Unit tests
- **React Testing Library**: Component tests
- **Playwright**: E2E tests

## 🚀 Build and Deployment

### Production Build

```bash
pnpm build
```

Automatic optimizations:
- Tree shaking
- Code splitting
- Minification
- Image optimization

### Environment Variables

```env
NEXT_PUBLIC_API_URL=http://localhost:9000
NEXT_PUBLIC_APP_NAME=JEB Incubator
```

## 📈 Performance

### Next.js Optimizations

- **Image Optimization**: Automatic image optimization
- **Font Optimization**: Optimized font loading
- **Bundle Analysis**: Bundle size analysis
- **ISR**: Incremental Static Regeneration

### Core Web Vitals Metrics

- **LCP**: < 2.5s
- **FID**: < 100ms
- **CLS**: < 0.1

## 🐛 Troubleshooting

### Common Issues

1. **API connection error**
   - Check that backend is running on port 9000
   - Verify CORS configuration

2. **TypeScript build error**
   - Check types
   - Update dependencies

3. **Styling issues**
   - Purge Tailwind cache
   - Check PostCSS configuration

### Debug

```bash
# Debug mode
DEBUG=* pnpm dev

# Bundle analysis
pnpm build && pnpm analyze
```

## 🤝 Contribution

### Code Standards

- **TypeScript strict**: Mandatory types
- **ESLint**: Respect style rules
- **Prettier**: Automatic formatting
- **Conventional Commits**: Standardized commit messages

### Development Workflow

1. Create a feature branch
2. Develop with tests
3. Lint and format code
4. Create a Pull Request
5. Review and merge

### Reusable Components

When adding new components:
- Use TypeScript
- Document props
- Add tests
- Follow shadcn/ui conventions

## 📚 Resources

### External Documentation

- [Next.js Documentation](https://nextjs.org/docs)
- [React 19 Documentation](https://react.dev)
- [Tailwind CSS](https://tailwindcss.com/docs)
- [shadcn/ui](https://ui.shadcn.com)
- [Framer Motion](https://www.framer.com/motion)

### Internal Guides

- UI components guide
- Design standards
- React best practices
- Page architecture

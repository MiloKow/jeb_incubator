"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function InvestorPortfolioPage() {
  return (
    <div className="p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">
            Portfolio
          </h1>
          <p className="text-gray-600">
            Track and manage your investment portfolio
          </p>
        </div>

        {/* Portfolio Content */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Investment Overview</CardTitle>
              <CardDescription>
                Your portfolio performance and investments
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12">
                <p className="text-gray-500 mb-4">
                  Your portfolio is currently empty
                </p>
                <p className="text-sm text-gray-400">
                  Start investing in startups to see your portfolio here
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
import { NextRequest, NextResponse } from "next/server";
import { AppError } from "@/domain/errors/app.errors";

export type RouteContext<TParams = Record<string, string>> = {
  params: Promise<TParams>;
};

export type ApiRouteHandler<TParams = Record<string, string>> = (
  request: NextRequest,
  context: RouteContext<TParams>
) => Promise<NextResponse>;

export function withErrorHandler<TParams = Record<string, string>>(
  handler: ApiRouteHandler<TParams>
): ApiRouteHandler<TParams> {
  return async (request: NextRequest, context: RouteContext<TParams>) => {
    try {
      return await handler(request, context);
    } catch (error) {
      if (error instanceof AppError) {
        return NextResponse.json(
          { error: error.message },
          { status: error.status }
        );
      }

      console.error("Unexpected API error:", error);
      return NextResponse.json(
        { error: "Internal server error" },
        { status: 500 }
      );
    }
  };
}

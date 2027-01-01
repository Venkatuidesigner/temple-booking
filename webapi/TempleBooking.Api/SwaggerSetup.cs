using System.Text.Json.Nodes;
using Microsoft.OpenApi;
using Swashbuckle.AspNetCore.SwaggerGen;
using TempleBooking.Api.Models;
using TempleBooking.Api.Security;

namespace TempleBooking.Api;

public static class SwaggerSetup
{
    private const string Bearer = "Bearer";

    public static void AddSwagger(this IServiceCollection services) => services.AddSwaggerGen(options =>
    {
        options.SwaggerDoc("v1", new OpenApiInfo
        {
            Title = "Temple booking API",
            Version = "v1",
            Description = "Festival booking for Sri Ranganathar Temple, Mecheri. "
                + "For the staff APIs, sign in first and paste the token under Authorize.",
        });
        options.IncludeXmlComments(Path.Combine(AppContext.BaseDirectory, "TempleBooking.Api.xml"));
        options.SupportNonNullableReferenceTypes();
        options.NonNullableReferenceTypesAsRequired();
        options.MapType<TimeOnly>(() => Text("06:00"));
        options.MapType<DateTime>(() => Text("2026-12-20T06:00"));
        options.OrderActionsBy(api => api.ActionDescriptor.EndpointMetadata
            .OfType<Microsoft.AspNetCore.Http.Metadata.ITagsMetadata>()
            .First().Tags[0]);
        options.AddSecurityDefinition(Bearer, new OpenApiSecurityScheme
        {
            Type = SecuritySchemeType.Http,
            Scheme = "bearer",
            Description = "The token from the sign-in API.",
        });
        options.OperationFilter<ErrorsAndLocks>();
    });

    private static OpenApiSchema Text(string example) =>
        new() { Type = JsonSchemaType.String, Example = JsonValue.Create(example) };

    /// <summary>Shows the errors of each API. Staff APIs also get a lock and the area they need.</summary>
    private class ErrorsAndLocks : IOperationFilter
    {
        public void Apply(OpenApiOperation operation, OperationFilterContext context)
        {
            var error = context.SchemaGenerator.GenerateSchema(typeof(ApiError), context.SchemaRepository);
            operation.Responses ??= [];
            operation.Responses["4XX"] = Problem("A rule said no. The code says which one", error);

            var staffOnly = context.ApiDescription.ActionDescriptor.EndpointMetadata
                .OfType<StaffOnlyAttribute>()
                .LastOrDefault();
            if (staffOnly is null) return;
            var areas = string.Join(", ", staffOnly.Areas.Select(x => x.ToString().ToLowerInvariant()));
            var who = areas.Length > 0 ? $"Needs one of these areas: **{areas}**." : "Any staff member.";
            operation.Description = $"{operation.Description}\n\n{who}".Trim();
            operation.Security =
            [
                new OpenApiSecurityRequirement
                {
                    [new OpenApiSecuritySchemeReference(Bearer, context.Document)] = [],
                },
            ];
            operation.Responses["401"] = Problem("Not signed in", error);
            operation.Responses["403"] = Problem("The role does not include this", error);
        }

        private static OpenApiResponse Problem(string text, IOpenApiSchema schema) => new()
        {
            Description = text,
            Content = new Dictionary<string, OpenApiMediaType> { ["application/json"] = new() { Schema = schema } },
        };
    }
}

using Npgsql;

namespace HealthHub.Infrastructure;

public static class DatabaseConnectionConfiguration
{
    public static NpgsqlConnectionStringBuilder GetConnectionStringBuilder(IConfiguration configuration)
    {
        var value = configuration.GetConnectionString("DefaultConnection");
        if (string.IsNullOrWhiteSpace(value))
        {
            throw new InvalidOperationException(
                "ConnectionStrings:DefaultConnection is not configured. Set it using .NET user-secrets for Development or the ConnectionStrings__DefaultConnection environment variable.");
        }

        NpgsqlConnectionStringBuilder connection;
        try
        {
            connection = new NpgsqlConnectionStringBuilder(value);
        }
        catch (ArgumentException)
        {
            throw new InvalidOperationException(
                "ConnectionStrings:DefaultConnection is not a valid Npgsql key/value connection string. Use Host, Database, Username, Password, and SSL Mode fields.");
        }

        if (string.IsNullOrWhiteSpace(connection.Host)
            || connection.Host.Contains("://", StringComparison.Ordinal)
            || connection.Host.Contains('@')
            || connection.Host.Contains('/')
            || connection.Host.Contains('?'))
        {
            throw new InvalidOperationException(
                "The Host field in ConnectionStrings:DefaultConnection must contain only the PostgreSQL server hostname. Do not include a URI scheme, credentials, path, or query string.");
        }

        if (string.IsNullOrWhiteSpace(connection.Database) || string.IsNullOrWhiteSpace(connection.Username))
        {
            throw new InvalidOperationException(
                "ConnectionStrings:DefaultConnection must include Database and Username values.");
        }

        if (connection.KeepAlive == 0) connection.KeepAlive = 30;
        if (connection.MinPoolSize == 0) connection.MinPoolSize = 1;
        if (connection.Timeout == 15) connection.Timeout = 30;

        return connection;
    }
}

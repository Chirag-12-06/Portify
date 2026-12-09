from psycopg_pool import ConnectionPool
from app.config.settings import settings


connection_pool = ConnectionPool(
    conninfo=settings.DATABASE_URL,
    min_size=1,
    max_size=5,
    open=False,
)


def connect_database():
    connection_pool.open()
    connection_pool.wait()
    print("PostgreSQL connection established")


def close_database():
    connection_pool.close()
    print("PostgreSQL connection closed")


def get_db_connection():
    return connection_pool.connection()
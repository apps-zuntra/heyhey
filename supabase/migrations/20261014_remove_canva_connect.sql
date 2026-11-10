-- Remove the retired external design integration from databases where it was deployed.
DROP TABLE IF EXISTS zuntra_canva_designs;
DROP TABLE IF EXISTS zuntra_canva_oauth_states;
DROP TABLE IF EXISTS zuntra_canva_connections;

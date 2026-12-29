-- Quem vê o preço de custo no painel (28/12, Fernando). O dono sempre vê; cada pessoa convidada nasce sem ver.
ALTER TABLE admins ADD COLUMN ver_custo INTEGER NOT NULL DEFAULT 0;
